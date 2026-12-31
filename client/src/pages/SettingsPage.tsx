import { useEffect, useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import { WellnessDisclaimer } from "@/components/VitalTrackBrand";
import { LoadingState } from "@/components/AuthGate";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";

export default function SettingsPage() {
  const { language, setLanguage, t } = useLanguage();
  const [, setLocation] = useLocation();
  const session = authClient.useSession();
  const profileQuery = trpc.profiles.getActive.useQuery();
  const updateSettings = trpc.profiles.updateSettings.useMutation();
  const updateTargets = trpc.profiles.updateTargets.useMutation();
  const utils = trpc.useUtils();
  const [units, setUnits] = useState<"metric" | "imperial">("metric");
  const [savedLanguage, setSavedLanguage] = useState<"en" | "es">("en");
  const [calories, setCalories] = useState("");
  const [carbohydrates, setCarbohydrates] = useState("");
  const [protein, setProtein] = useState("");
  const [fat, setFat] = useState("");
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const bundle = profileQuery.data;

  useEffect(() => {
    if (!bundle) return;
    const profileLanguage = bundle.profile.language === "es" ? "es" : "en";
    setUnits(bundle.profile.units);
    setSavedLanguage(profileLanguage);
    setLanguage(profileLanguage);
    setCalories(bundle.targets?.targetCaloriesKcal?.toString() ?? "");
    setCarbohydrates(bundle.targets?.carbohydratePercent?.toString() ?? "");
    setProtein(bundle.targets?.proteinPercent?.toString() ?? "");
    setFat(bundle.targets?.fatPercent?.toString() ?? "");
  }, [bundle, setLanguage]);

  useEffect(() => {
    try {
      setLargeText(localStorage.getItem("vitaltrack-large-text") === "true");
      setHighContrast(localStorage.getItem("vitaltrack-high-contrast") === "true");
    } catch {
      // Accessibility controls stay available in memory even without storage.
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("large-text", largeText);
    document.documentElement.classList.toggle("high-contrast", highContrast);
    try {
      localStorage.setItem("vitaltrack-large-text", String(largeText));
      localStorage.setItem("vitaltrack-high-contrast", String(highContrast));
    } catch {
      // Preferences remain active until the page is closed.
    }
  }, [largeText, highContrast]);

  async function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      await updateSettings.mutateAsync({ units, language: savedLanguage });
      setLanguage(savedLanguage);
      setNotice(t("settingsSaved"));
      await utils.profiles.getActive.invalidate();
    } catch {
      setError(t("genericError"));
    }
  }

  async function saveTargetChoices(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const readNumber = (value: string) => value.trim() === "" ? null : Number(value);
    try {
      await updateTargets.mutateAsync({
        targetCaloriesKcal: readNumber(calories),
        carbohydratePercent: readNumber(carbohydrates),
        proteinPercent: readNumber(protein),
        fatPercent: readNumber(fat),
      });
      await utils.profiles.getActive.invalidate();
      setNotice(t("targetSaved"));
    } catch {
      setError(t("genericError"));
    }
  }

  async function signOut() {
    try {
      await authClient.signOut();
    } finally {
      await fetch("/api/profile-session", { method: "DELETE", credentials: "include" }).catch(() => undefined);
      setLocation("/");
    }
  }

  if (profileQuery.isPending) return <LoadingState label={t("loading")} />;
  if (!bundle) return <main className="page-shell"><p role="alert">{t("genericError")}</p></main>;
  const estimate = bundle.energyEstimate;
  const ageSupportsAdultMacros = ["19_30", "31_45", "46_64", "65_78"].includes(bundle.profile.ageBand ?? "");

  return (
    <main className="page-shell page-shell--wide">
      <header className="settings-topbar">
        <div><span className="eyebrow">{t("currentProfile")}</span><h1>{bundle.profile.displayName}</h1></div>
        <div className="settings-topbar__actions"><a className="button button--secondary" href="/app/profiles">{t("profileManagement")}</a><button className="button button--ghost" type="button" onClick={() => void signOut()}>{t("signOut")}</button></div>
      </header>
      <WellnessDisclaimer />
      <div className="settings-columns">
        <section className="settings-card">
          <span className="eyebrow">{t("targets")}</span>
          <h2>{t("formulaTitle")}</h2>
          <p>{t("formulaIntro")}</p>
          <div className="reference-value" aria-live="polite">
            {estimate.status === "estimate" && <><span>{t("estimatedValue")}</span><strong>{estimate.kcal.toLocaleString(language)} kcal/day</strong></>}
            {estimate.status === "range" && <><span>{t("estimatedRange")}</span><strong>{estimate.lowKcal.toLocaleString(language)}–{estimate.highKcal.toLocaleString(language)} kcal/day</strong></>}
            {estimate.status === "unavailable" && <span>{t("estimateUnavailable")}</span>}
          </div>
          {bundle.targets?.targetCaloriesKcal !== null && bundle.targets?.targetCaloriesKcal !== undefined && bundle.targets.carbohydratesGrams !== null && <p className="field-note">For your chosen {bundle.targets.targetCaloriesKcal} kcal target, the selected macro split converts to approximately {bundle.targets.carbohydratesGrams} g carbohydrates, {bundle.targets.proteinGrams} g protein, and {bundle.targets.fatGrams} g fat per day (4/4/9 kcal per gram).</p>}
          <p className="field-note">Formula: 10 × weight (kg) + 6.25 × height (cm) − 5 × age (years) + 5 (male coefficient) or −161 (female coefficient). Selected age-band midpoint: {bundle.profile.ageBand ?? "not provided"}.</p>
          <p className="field-note">Activity and goal do not change the result. It is a resting-energy estimate, not total daily energy; no automatic loss/gain adjustment is applied.</p>
          <a className="text-link" href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noreferrer">Mifflin et al. (1990), PubMed</a>
          <form className="stack-form settings-form" onSubmit={event => void saveTargetChoices(event)}>
            <label>{t("calorieTarget")}<input type="number" min="500" max="10000" step="1" inputMode="numeric" value={calories} onChange={event => setCalories(event.target.value)} /><span className="field-note">{t("targetHelp")}</span></label>
            <fieldset className="macro-fieldset" disabled={!ageSupportsAdultMacros}>
              <legend>{t("macroSplit")}</legend>
              <div className="macro-inputs">
                <label>{t("carbohydrate")} %<input type="number" min="45" max="65" value={carbohydrates} onChange={event => setCarbohydrates(event.target.value)} /></label>
                <label>{t("protein")} %<input type="number" min="10" max="35" value={protein} onChange={event => setProtein(event.target.value)} /></label>
                <label>{t("fat")} %<input type="number" min="20" max="35" value={fat} onChange={event => setFat(event.target.value)} /></label>
              </div>
              <p className="field-note">{t("macroHelp")}</p>
              {ageSupportsAdultMacros && <button className="button button--ghost button--small" type="button" onClick={() => { setCarbohydrates("50"); setProtein("20"); setFat("30"); }}>{t("exampleSplit")}</button>}
            </fieldset>
            {!ageSupportsAdultMacros && <p className="field-note">Adult macro reference ranges are not applied to this age selection. You may still set a manual calorie target.</p>}
            {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="form-success" role="status">{notice}</p>}
            <button className="button button--primary" type="submit" disabled={updateTargets.isPending}>{updateTargets.isPending ? t("saving") : t("saveTargets")}</button>
          </form>
        </section>
        <section className="settings-card">
          <span className="eyebrow">{t("settings")}</span>
          <h2>{t("settings")}</h2>
          <form className="stack-form settings-form" onSubmit={event => void savePreferences(event)}>
            <label>{t("units")}<select value={units} onChange={event => setUnits(event.target.value as "metric" | "imperial")}><option value="metric">Metric</option><option value="imperial">Imperial</option></select></label>
            <label>{t("language")}<select value={savedLanguage} onChange={event => setSavedLanguage(event.target.value as "en" | "es")}><option value="en">English</option><option value="es">Español</option></select></label>
            <button className="button button--secondary" type="submit" disabled={updateSettings.isPending}>{t("saveSettings")}</button>
          </form>
          <div className="accessibility-options">
            <h3>Accessibility</h3>
            <label className="check-row"><input type="checkbox" checked={largeText} onChange={event => setLargeText(event.target.checked)} />Large text</label>
            <label className="check-row"><input type="checkbox" checked={highContrast} onChange={event => setHighContrast(event.target.checked)} />High contrast</label>
          </div>
          <div className="settings-links">
            <a href="/privacy">{t("privacy")}</a><a href="/safety">{t("safety")}</a><a href="/faq">FAQ</a>
          </div>
          <p className="field-note">{t("noAI")}</p>
          <p className="field-note">{t("exportDelete")}</p>
        </section>
      </div>
      {session.data?.user?.email && <p className="account-footnote">Signed in as {session.data.user.email}</p>}
    </main>
  );
}
