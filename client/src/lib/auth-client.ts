import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  fetchOptions: {
    credentials: "include",
  },
  sessionOptions: {
    refetchOnWindowFocus: true,
    refetchWhenOffline: false,
  },
});

export type AuthProviderStatus = {
  emailSignUpEnabled: boolean;
  passwordSignInEnabled: boolean;
  googleEnabled: boolean;
  appleEnabled: boolean;
};

export const unavailableAuthProviders: AuthProviderStatus = {
  emailSignUpEnabled: false,
  passwordSignInEnabled: false,
  googleEnabled: false,
  appleEnabled: false,
};
