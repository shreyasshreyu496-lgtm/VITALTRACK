import { resolveAuthRuntimeConfig } from "./auth-runtime";

export function getPublicAuthStatus() {
  const runtime = resolveAuthRuntimeConfig();
  return {
    emailSignUpEnabled: runtime.emailDeliveryConfigured,
    passwordSignInEnabled: true,
    googleEnabled: runtime.providers.google,
    appleEnabled: runtime.providers.apple,
  } as const;
}
