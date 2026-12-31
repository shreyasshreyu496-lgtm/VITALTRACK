import { VitalTrackMark, WellnessDisclaimer } from "@/components/VitalTrackBrand";
import { useLanguage } from "@/lib/i18n";

export function PrivacyPage() {
  const { t } = useLanguage();
  return (
    <main className="page-shell page-shell--narrow">
      <VitalTrackMark />
      <span className="eyebrow">{t("privacy")}</span>
      <h1>{t("privacyTitle")}</h1>
      <p>{t("privacyBody")}</p>
      <p className="notice-card">{t("privacyCaveat")}</p>
      <p><a className="text-link" href="/">{t("back")}</a></p>
    </main>
  );
}

export function SafetyPage() {
  const { t } = useLanguage();
  return (
    <main className="page-shell page-shell--narrow">
      <VitalTrackMark />
      <span className="eyebrow">{t("safety")}</span>
      <h1>{t("safetyTitle")}</h1>
      <WellnessDisclaimer />
      <p>{t("safetyBody")}</p>
      <p><a className="text-link" href="/">{t("back")}</a></p>
    </main>
  );
}

export function FAQPage() {
  const { t } = useLanguage();
  return (
    <main className="page-shell page-shell--narrow">
      <VitalTrackMark />
      <span className="eyebrow">FAQ</span>
      <h1>{t("faqTitle")}</h1>
      <WellnessDisclaimer />
      <div className="faq-list">
        <section><h2>{t("faqA1")}</h2><p>{t("faqA2")}</p></section>
        <section><h2>{t("faqB1")}</h2><p>{t("faqB2")}</p></section>
        <section><h2>{t("faqC1")}</h2><p>{t("faqC2")}</p></section>
      </div>
      <p><a className="text-link" href="/">{t("back")}</a></p>
    </main>
  );
}
