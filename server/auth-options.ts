import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import type { BetterAuthOptions } from "better-auth";
import { importPKCS8, SignJWT } from "jose";
import {
  authAccounts,
  authSessions,
  authUsers,
  authVerifications,
} from "../drizzle/schema";
import type { getDb } from "./db";
import { getBetterAuthSecret } from "./auth-secret";
import { resolveAuthRuntimeConfig } from "./auth-runtime";
import { sendAuthEmail } from "./email";

export type VitalTrackDatabase = NonNullable<Awaited<ReturnType<typeof getDb>>>;

export function createAuthOptions(
  database: VitalTrackDatabase,
  env: NodeJS.ProcessEnv = process.env,
): BetterAuthOptions {
  const runtime = resolveAuthRuntimeConfig(env);
  const socialProviders: NonNullable<BetterAuthOptions["socialProviders"]> = {};

  if (runtime.providers.google) {
    socialProviders.google = {
      clientId: env.GOOGLE_CLIENT_ID!,
      clientSecret: env.GOOGLE_CLIENT_SECRET!,
    };
  }

  if (runtime.providers.apple) {
    socialProviders.apple = async () => {
      const privateKey = env.APPLE_PRIVATE_KEY!.replace(/\\n/g, "\n");
      const signingKey = await importPKCS8(privateKey, "ES256");
      const now = Math.floor(Date.now() / 1000);
      const clientSecret = await new SignJWT({})
        .setProtectedHeader({ alg: "ES256", kid: env.APPLE_KEY_ID! })
        .setIssuer(env.APPLE_TEAM_ID!)
        .setSubject(env.APPLE_CLIENT_ID!)
        .setAudience("https://appleid.apple.com")
        .setIssuedAt(now)
        .setExpirationTime(now + 180 * 24 * 60 * 60)
        .sign(signingKey);

      return {
        clientId: env.APPLE_CLIENT_ID!,
        clientSecret,
      };
    };
  }

  return {
    appName: "VitalTrack",
    baseURL: runtime.baseURL,
    secret: getBetterAuthSecret(env),
    trustedOrigins: runtime.trustedOrigins,
    database: drizzleAdapter(database, {
      provider: "mysql",
      schema: {
        user: authUsers,
        session: authSessions,
        account: authAccounts,
        verification: authVerifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: !runtime.emailDeliveryConfigured,
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await sendAuthEmail(user.email, url, "password-reset");
      },
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url }) => {
        await sendAuthEmail(user.email, url, "verification");
      },
      autoSignInAfterVerification: false,
    },
    socialProviders,
    advanced: {
      trustedProxyHeaders: true,
      defaultCookieAttributes: runtime.cookieAttributes,
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 20,
    },
  };
}
