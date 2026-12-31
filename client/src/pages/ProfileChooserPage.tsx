import { useState } from "react";
import { useLocation } from "wouter";
import { WellnessDisclaimer } from "@/components/VitalTrackBrand";
import { LoadingState } from "@/components/AuthGate";
import { useLanguage } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";

export default function ProfileChooserPage() {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const profiles = trpc.profiles.list.useQuery(undefined, { retry: false });
  const utils = trpc.useUtils();
  const activateSingle = trpc.profiles.activateSingle.useMutation();
  const activate = trpc.profiles.activate.useMutation();
  const [pins, setPins] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const pending = activateSingle.isPending || activate.isPending;

  async function openProfile(profileId: string) {
    setError("");
    try {
      if (profiles.data?.length === 1) {
        await activateSingle.mutateAsync({ profileId });
      } else {
        await activate.mutateAsync({ profileId, pin: pins[profileId] ?? "" });
      }
      await utils.profiles.current.invalidate();
      setLocation("/app/settings");
    } catch {
      setError("Unable to verify that profile PIN. Try again later if the profile has been temporarily locked.");
    }
  }

  if (profiles.isPending) return <LoadingState label={t("loading")} />;

  return (
    <main className="page-shell page-shell--wide">
      <header className="page-heading">
        <span className="eyebrow">{t("profileManagement")}</span>
        <h1>{t("chooseProfile")}</h1>
        <p className="muted">{t("chooseProfileIntro")}</p>
      </header>
      <WellnessDisclaimer />
      {profiles.data?.length === 0 && <a className="button button--primary" href="/onboarding">{t("saveProfile")}</a>}
      <div className="profile-list">
        {profiles.data?.map(profile => (
          <section className="profile-card" key={profile.id}>
            <div className="profile-avatar" aria-hidden="true">{profile.displayName.slice(0, 1).toUpperCase()}</div>
            <div className="profile-card__body"><h2>{profile.displayName}</h2><p className="field-note">{t("chooseProfileIntro")}</p></div>
            {profiles.data.length > 1 && <label className="profile-pin-field">{t("profilePinLabel")}<input type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" value={pins[profile.id] ?? ""} onChange={event => setPins(current => ({ ...current, [profile.id]: event.target.value.replace(/\D/g, "").slice(0, 6) }))} /></label>}
            <button className="button button--secondary" type="button" onClick={() => void openProfile(profile.id)} disabled={pending || (profiles.data.length > 1 && (pins[profile.id] ?? "").length !== 6)}>{t("openProfile")}</button>
          </section>
        ))}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {profiles.data && profiles.data.length > 0 && <a className="button button--secondary" href="/app/profiles/new">{t("addProfile")}</a>}
    </main>
  );
}
