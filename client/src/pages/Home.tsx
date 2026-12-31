import { VitalTrackMark } from "@/components/VitalTrackBrand";
import { useLanguage } from "@/lib/i18n";

export default function Home() {
  const { language, setLanguage, t } = useLanguage();
  return (
    <main className="welcome-page">
      <header className="welcome-header">
        <VitalTrackMark />
        <label className="language-picker">
          <span className="sr-only">{t("language")}</span>
          <select value={language} onChange={event => setLanguage(event.target.value === "es" ? "es" : "en")}>
            <option value="en">English</option>
            <option value="es">Español</option>
          </select>
        </label>
      </header>
      <section className="welcome-copy" aria-labelledby="welcome-title">
        <span className="eyebrow">{t("foundation")}</span>
        <h1 id="welcome-title">{t("welcome")}</h1>
        <p className="welcome-lede">{t("tagline")}</p>
        <p className="welcome-body">{t("welcomeBody")}</p>
        <a className="button button--primary button--large" href="/auth/sign-up">{t("oneCta")}</a>
        <p className="welcome-signin"><a href="/auth/sign-in">{t("signIn")}</a></p>
        <p className="phase-note">{t("futureFeatures")}</p>
      </section>
      <footer className="welcome-footer">
        <p>{t("noMedical")}</p>
        <nav aria-label="Information"><a href="/privacy">{t("privacy")}</a><a href="/safety">{t("safety")}</a><a href="/faq">FAQ</a></nav>
      </footer>
    </main>
  );
}
