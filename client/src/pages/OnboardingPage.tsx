import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import { WellnessDisclaimer } from "@/components/VitalTrackBrand";
import { useLanguage } from "@/lib/i18n";
import { calculateRestingEnergy } from "@shared/targets";
import { trpc } from "@/lib/trpc";

export default function OnboardingPage({ additional = false }: { additional?: boolean }) {
  const { language, setLanguage, t } = useLanguage();
  const [, setLocation] = useLocation();
  const profiles = trpc.profiles.list.useQuery(undefined, { retry: false });
  const utils = trpc.useUtils();
  const firstMutation = trpc.profiles.onboard.useMutation();
  const addMutation = trpc.profiles.create.useMutation();
  const [displayName, setDisplayName] = useState("");
  const [ageBand, setAgeBand] = useState("skip");
  const [sex, setSex] = useState("skip");
  const [heightValue, setHeightValue] = useState("");
  const [weightValue, setWeightValue] = useState("");
  const [activityLevel, setActivityLevel] = useState("skip");
  const [goal, setGoal] = useState("skip");
  const [dietaryPreferences, setDietaryPreferences] = useState("");
  const [allergies, setAllergies] = useState("");
  const [units, setUnits] = useState<"metric" | "imperial">("metric");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const pending = firstMutation.isPending || addMutation.isPending;

  useEffect(() => {
    if (!additional && profiles.data?.length) setLocation("/app/profiles");
  }, [additional, profiles.data, setLocation]);

  const heightCm = useMemo(() => {
    const value = Number(heightValue);
    if (!heightValue || !Number.isFinite(value)) return null;
    return Math.round(units === "imperial" ? value * 2.54 : value);
  }, [heightValue, units]);
  const weightGrams = useMemo(() => {
    const value = Number(weightValue);
    if (!weightValue || !Number.isFinite(value)) return null;
    return Math.round((units === "imperial" ? value * 0.45359237 : value) * 1000);
  }, [weightValue, units]);
  const estimate = calculateRestingEnergy({
    ageBand: ageBand as "under_19" | "19_30" | "31_45" | "46_64" | "65_78" | "over_78" | "skip",
    sex: sex === "female" || sex === "male" ? sex : null,
    heightCm,
    weightGrams,
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (pin !== confirmPin) {
      setError(language === "es" ? "Los PIN no coinciden." : "The PINs do not match.");
      return;
    }
    const sexForEquation: "female" | "male" | null = sex === "female" || sex === "male" ? sex : null;
    const payload = {
      displayName: displayName.trim(),
      ageBand: ageBand as "under_19" | "19_30" | "31_45" | "46_64" | "65_78" | "over_78" | "skip",
      sexForEquation,
      heightCm,
      weightKg: weightGrams === null ? null : weightGrams / 1000,
      activityLevel: activityLevel === "skip" ? null : activityLevel as "sedentary" | "light" | "moderate" | "high" | "athlete",
      goal: goal === "skip" ? null : goal as "maintain" | "improve_fitness" | "lose_weight" | "gain_weight" | "manage_health",
      dietaryPreferences: dietaryPreferences.trim() || null,
      allergies: allergies.trim() || null,
      units,
      language,
      pin,
    };
    try {
      if (additional) await addMutation.mutateAsync(payload);
      else await firstMutation.mutateAsync(payload);
      setLanguage(language);
      await utils.profiles.list.invalidate();
      setLocation("/app/settings");
    } catch {
      setError(t("genericError"));
    }
  }

  return (
    <main className="page-shell page-shell--wide">
      <header className="page-heading">
        <a className="text-link" href={additional ? "/app/profiles" : "/"}>{t("back")}</a>
        <span className="eyebrow">{t("foundation")}</span>
        <h1>{t("onboardingTitle")}</h1>
        <p className="muted">{t("onboardingIntro")}</p>
      </header>
      <WellnessDisclaimer />
      <form className="onboarding-form" onSubmit={event => void submit(event)}>
        <div className="form-grid">
          <label>{t("profileName")}<input value={displayName} onChange={event => setDisplayName(event.target.value)} maxLength={80} required autoComplete="nickname" /><span className="field-note">{t("profileNameHelp")}</span></label>
          <label>{t("ageRange")}<select value={ageBand} onChange={event => setAgeBand(event.target.value)}><option value="skip">{language === "es" ? "Omitir" : "Skip"}</option><option value="under_19">Under 19</option><option value="19_30">19–30</option><option value="31_45">31–45</option><option value="46_64">46–64</option><option value="65_78">65–78</option><option value="over_78">Over 78</option></select><span className="field-note">{t("ageHelp")}</span></label>
          <label>{t("sexEquation")}<select value={sex} onChange={event => setSex(event.target.value)}><option value="skip">{language === "es" ? "Omitir" : "Skip"}</option><option value="female">{language === "es" ? "Femenino" : "Female"}</option><option value="male">{language === "es" ? "Masculino" : "Male"}</option></select><span className="field-note">{t("sexHelp")}</span></label>
          <label>{t("units")}<select value={units} onChange={event => setUnits(event.target.value as "metric" | "imperial")}><option value="metric">Metric (cm, kg)</option><option value="imperial">Imperial (in, lb)</option></select></label>
          <label>{t("height")} ({units === "metric" ? "cm" : "in"})<input type="number" inputMode="decimal" min={units === "metric" ? 100 : 39} max={units === "metric" ? 250 : 98} step="0.1" value={heightValue} onChange={event => setHeightValue(event.target.value)} /><span className="field-note">{t("measurementHelp")}</span></label>
          <label>{t("weight")} ({units === "metric" ? "kg" : "lb"})<input type="number" inputMode="decimal" min={units === "metric" ? 25 : 55} max={units === "metric" ? 350 : 772} step="0.1" value={weightValue} onChange={event => setWeightValue(event.target.value)} /><span className="field-note">{t("measurementHelp")}</span></label>
          <label>{t("activity")}<select value={activityLevel} onChange={event => setActivityLevel(event.target.value)}><option value="skip">{language === "es" ? "Omitir" : "Skip"}</option><option value="sedentary">{language === "es" ? "Sedentario" : "Sedentary"}</option><option value="light">{language === "es" ? "Ligero" : "Light"}</option><option value="moderate">{language === "es" ? "Moderado" : "Moderate"}</option><option value="high">{language === "es" ? "Alto" : "High"}</option><option value="athlete">{language === "es" ? "Muy alto / atleta" : "Very high / athlete"}</option></select><span className="field-note">{t("activityHelp")}</span></label>
          <label>{t("goal")}<select value={goal} onChange={event => setGoal(event.target.value)}><option value="skip">{language === "es" ? "Omitir" : "Skip"}</option><option value="maintain">{language === "es" ? "Mantener hábitos" : "Maintain habits"}</option><option value="improve_fitness">{language === "es" ? "Mejorar condición física" : "Improve fitness"}</option><option value="lose_weight">{language === "es" ? "Pérdida de peso" : "Weight loss"}</option><option value="gain_weight">{language === "es" ? "Aumento de peso" : "Weight gain"}</option><option value="manage_health">{language === "es" ? "Bienestar general" : "General wellness"}</option></select><span className="field-note">{t("goalHelp")}</span></label>
          <label className="form-grid__wide">{t("preferences")}<textarea rows={3} value={dietaryPreferences} onChange={event => setDietaryPreferences(event.target.value)} maxLength={2000} /><span className="field-note">{t("preferencesHelp")}</span></label>
          <label className="form-grid__wide">{t("allergies")}<textarea rows={2} value={allergies} onChange={event => setAllergies(event.target.value)} maxLength={2000} /></label>
        </div>
        <section className="estimate-card" aria-labelledby="formula-title">
          <div><span className="eyebrow">{t("formulaTitle")}</span><h2 id="formula-title">{t("formulaIntro")}</h2></div>
          {estimate.status === "estimate" && <strong>{t("estimatedValue")}: {estimate.kcal.toLocaleString(language)} kcal/day</strong>}
          {estimate.status === "range" && <strong>{t("estimatedRange")}: {estimate.lowKcal.toLocaleString(language)}–{estimate.highKcal.toLocaleString(language)} kcal/day</strong>}
          {estimate.status === "unavailable" && <p>{t("estimateUnavailable")}</p>}
          <p className="field-note">{t("estimateAssumption")}</p>
          <p className="field-note">Published formula: 10 × kg + 6.25 × cm − 5 × years + 5 (male coefficient) or −161 (female coefficient). Age-band midpoint is used.</p>
          <a className="text-link" href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noreferrer">Mifflin et al. (1990), PubMed</a>
        </section>
        <section className="pin-card">
          <label>{t("profilePin")}<input type="password" inputMode="numeric" pattern="[0-9]{6}" minLength={6} maxLength={6} autoComplete="off" value={pin} onChange={event => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))} required /></label>
          <label>{t("confirmPin")}<input type="password" inputMode="numeric" pattern="[0-9]{6}" minLength={6} maxLength={6} autoComplete="off" value={confirmPin} onChange={event => setConfirmPin(event.target.value.replace(/\D/g, "").slice(0, 6))} required /></label>
          <p className="field-note">{t("pinHelp")}</p>
        </section>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button--primary button--large" type="submit" disabled={pending || profiles.isPending}>{pending ? t("saving") : t("saveProfile")}</button>
      </form>
    </main>
  );
}
