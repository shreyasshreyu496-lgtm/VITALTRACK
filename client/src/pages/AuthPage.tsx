import { useEffect, useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import { VitalTrackMark } from "@/components/VitalTrackBrand";
import { authClient, unavailableAuthProviders, type AuthProviderStatus } from "@/lib/auth-client";
import { useLanguage } from "@/lib/i18n";

type AuthMode = "signin" | "signup";

function useProviderStatus() {
  const [status, setStatus] = useState<AuthProviderStatus>(unavailableAuthProviders);
  useEffect(() => {
    let active = true;
    fetch("/api/auth/providers", { credentials: "include", cache: "no-store" })
      .then(response => response.ok ? response.json() as Promise<AuthProviderStatus> : Promise.reject(new Error("unavailable")))
      .then(value => { if (active) setStatus(value); })
      .catch(() => { if (active) setStatus(unavailableAuthProviders); });
    return () => { active = false; };
  }, []);
  return status;
}

export default function AuthPage({ mode }: { mode: AuthMode }) {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const status = useProviderStatus();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const isSignup = mode === "signup";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);
    try {
      if (isSignup) {
        if (!status.emailSignUpEnabled) {
          setError(t("noEmailSetup"));
          return;
        }
        const result = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
          callbackURL: "/auth/verify-email",
        });
        if (result.error) throw new Error(result.error.code ?? "signup_failed");
        setMessage(t("checkInbox"));
      } else {
        const result = await authClient.signIn.email({
          email: email.trim(),
          password,
          callbackURL: "/app/profiles",
        });
        if (result.error) throw new Error(result.error.code ?? "signin_failed");
        setLocation("/app/profiles");
      }
    } catch {
      setError(t("genericError"));
    } finally {
      setPending(false);
    }
  }

  async function signInSocial(provider: "google" | "apple", enabled: boolean) {
    if (!enabled) return;
    setError("");
    setPending(true);
    try {
      const result = await authClient.signIn.social({ provider, callbackURL: "/app/profiles" });
      if (result.error) setError(t("genericError"));
    } catch {
      setError(t("genericError"));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth-page">
      <header className="auth-header"><VitalTrackMark /><a href="/">{t("back")}</a></header>
      <section className="auth-card" aria-labelledby="auth-title">
        <span className="eyebrow">{t("foundation")}</span>
        <h1 id="auth-title">{isSignup ? t("signUpTitle") : t("signInTitle")}</h1>
        <p className="muted">{t("accountIntro")}</p>
        <form onSubmit={event => void submit(event)} className="stack-form">
          {isSignup && <label>{t("fullName")}<input autoComplete="name" value={name} onChange={event => setName(event.target.value)} required maxLength={120} /></label>}
          <label>{t("email")}<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required maxLength={320} /></label>
          <label>{t("password")}<input type="password" autoComplete={isSignup ? "new-password" : "current-password"} value={password} onChange={event => setPassword(event.target.value)} required minLength={isSignup ? 12 : 1} maxLength={128} /></label>
          {isSignup && <p className="field-note">{t("noMedical")}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-success" role="status">{message}</p>}
          <button className="button button--primary button--large" type="submit" disabled={pending || (isSignup && !status.emailSignUpEnabled)}>
            {pending ? t("saving") : isSignup ? t("createAccount") : t("signIn")}
          </button>
        </form>
        {!status.emailSignUpEnabled && isSignup && <p className="availability-note" role="status">{t("noEmailSetup")}</p>}
        {!isSignup && <p className="auth-links"><a href="/auth/forgot-password">{t("forgotPassword")}</a></p>}
        <div className="social-divider"><span>or</span></div>
        <div className="stack-form">
          <button className="button button--social" type="button" disabled={!status.googleEnabled || pending} onClick={() => void signInSocial("google", status.googleEnabled)}>{t("continueGoogle")}{!status.googleEnabled ? " · not configured" : ""}</button>
          <button className="button button--social" type="button" disabled={!status.appleEnabled || pending} onClick={() => void signInSocial("apple", status.appleEnabled)}>{t("continueApple")}{!status.appleEnabled ? " · not configured" : ""}</button>
        </div>
        {!status.googleEnabled && !status.appleEnabled && <p className="availability-note">{t("providerSetup")}</p>}
        <p className="auth-switch"><a href={isSignup ? "/auth/sign-in" : "/auth/sign-up"}>{isSignup ? t("alreadyHaveAccount") : t("needAccount")}</a></p>
      </section>
      <p className="auth-footer">{t("noMedical")}</p>
    </main>
  );
}
