import { useState, type FormEvent } from "react";
import { useLanguage } from "@/lib/i18n";
import { authClient } from "@/lib/auth-client";
import { VitalTrackMark } from "@/components/VitalTrackBrand";
import { useProviderStatus } from "@/lib/use-auth-status";

export function ForgotPasswordPage() {
  const { t } = useLanguage();
  const status = useProviderStatus();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: "/auth/reset-password" });
      if (result.error) throw new Error("reset unavailable");
      setDone(true);
    } catch {
      setError(t("genericError"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page"><header className="auth-header"><VitalTrackMark /><a href="/auth/sign-in">{t("back")}</a></header><section className="auth-card">
      <h1>{t("passwordReset")}</h1>
      {!status.emailSignUpEnabled ? <p className="availability-note">{t("noEmailSetup")}</p> : <form className="stack-form" onSubmit={event => void submit(event)}>
        <label>{t("email")}<input type="email" autoComplete="email" required maxLength={320} value={email} onChange={event => setEmail(event.target.value)} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        {done && <p className="form-success" role="status">{t("checkInbox")}</p>}
        <button className="button button--primary" type="submit" disabled={busy}>{busy ? t("saving") : t("sendReset")}</button>
      </form>}
    </section></main>
  );
}

export function ResetPasswordPage() {
  const { t } = useLanguage();
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) throw new Error("reset unavailable");
      setDone(true);
    } catch {
      setError(t("genericError"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page"><header className="auth-header"><VitalTrackMark /><a href="/auth/sign-in">{t("back")}</a></header><section className="auth-card">
      <h1>{t("passwordReset")}</h1>
      {!token ? <p className="form-error" role="alert">{t("genericError")}</p> : <form className="stack-form" onSubmit={event => void submit(event)}>
        <label>{t("newPassword")}<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        {done && <p className="form-success" role="status">{t("resetComplete")}</p>}
        <button className="button button--primary" type="submit" disabled={busy}>{busy ? t("saving") : t("updatePassword")}</button>
      </form>}
    </section></main>
  );
}

export function VerifyEmailPage() {
  const { t } = useLanguage();
  const status = useProviderStatus();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.sendVerificationEmail({ email: email.trim(), callbackURL: "/auth/sign-in" });
      if (result.error) throw new Error("verification unavailable");
      setMessage(t("checkInbox"));
    } catch {
      setError(t("genericError"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page"><header className="auth-header"><VitalTrackMark /><a href="/auth/sign-in">{t("back")}</a></header><section className="auth-card">
      <h1>{t("verifyEmail")}</h1>
      {!status.emailSignUpEnabled ? <p className="availability-note">{t("noEmailSetup")}</p> : <form className="stack-form" onSubmit={event => void submit(event)}>
        <label>{t("email")}<input type="email" autoComplete="email" required maxLength={320} value={email} onChange={event => setEmail(event.target.value)} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}
        <button className="button button--primary" type="submit" disabled={busy}>{busy ? t("saving") : t("resendVerification")}</button>
      </form>}
    </section></main>
  );
}
