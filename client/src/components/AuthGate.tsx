import { useEffect, type ReactNode } from "react";
import { useLocation } from "wouter";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";

export function LoadingState({ label }: { label?: string }) {
  return (
    <main className="page-shell page-shell--center" aria-live="polite">
      <div className="loading-mark" aria-hidden="true" />
      <p>{label ?? "Loading…"}</p>
    </main>
  );
}

export function AuthGate({ children, allowNoProfile = false }: { children: ReactNode; allowNoProfile?: boolean }) {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const session = authClient.useSession();
  const user = session.data?.user ?? null;
  const profiles = trpc.profiles.list.useQuery(undefined, {
    enabled: Boolean(user),
    retry: false,
  });
  const currentProfile = trpc.profiles.current.useQuery(undefined, {
    enabled: Boolean(user && !allowNoProfile && profiles.data && profiles.data.length > 0),
    retry: false,
  });

  useEffect(() => {
    if (session.isPending) return;
    if (!user) {
      setLocation("/auth/sign-in");
      return;
    }
    if (allowNoProfile || profiles.isPending || !profiles.data) return;
    if (profiles.data.length === 0) {
      setLocation("/onboarding");
      return;
    }
    if (!currentProfile.isPending && currentProfile.data === null) {
      setLocation("/app/profiles");
    }
  }, [allowNoProfile, currentProfile.data, currentProfile.isPending, profiles.data, profiles.isPending, session.isPending, setLocation, user]);

  if (session.isPending || (user && profiles.isPending)) return <LoadingState label={t("loading")} />;
  if (session.error || profiles.error || currentProfile.error) {
    return (
      <main className="page-shell page-shell--center">
        <section className="notice-card" role="alert">
          <h1>{t("brand")}</h1>
          <p>{t("genericError")}</p>
          <button className="button button--secondary" onClick={() => void session.refetch()}>{t("retry")}</button>
        </section>
      </main>
    );
  }
  if (!user) return <LoadingState label={t("loading")} />;
  if (!allowNoProfile && profiles.data?.length && (currentProfile.isPending || !currentProfile.data)) {
    return <LoadingState label={t("loading")} />;
  }
  return <>{children}</>;
}
