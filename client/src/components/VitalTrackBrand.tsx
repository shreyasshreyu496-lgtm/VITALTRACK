import { useLanguage } from "@/lib/i18n";

export function VitalTrackMark({ compact = false }: { compact?: boolean }) {
  const { t } = useLanguage();
  return (
    <a className={`brand-lockup${compact ? " brand-lockup--compact" : ""}`} href="/" aria-label={t("brand")}>
      <svg className="brand-mark" viewBox="0 0 48 48" role="img" aria-label="VitalTrack ring mark">
        <circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" strokeWidth="5" strokeDasharray="93 14" strokeLinecap="round" transform="rotate(-35 24 24)" />
        <path d="M9 25h8l4-8 6 15 4-7h8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{t("brand")}</span>
    </a>
  );
}

export function WellnessDisclaimer() {
  const { t } = useLanguage();
  return (
    <aside className="wellness-disclaimer" aria-label={t("disclaimerTitle")}>
      <strong>{t("disclaimerTitle")}</strong>
      <span>{t("disclaimerBody")}</span>
    </aside>
  );
}
