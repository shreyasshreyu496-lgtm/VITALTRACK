export const PREVIEW_AUTH_HOST = "8328-i10ri0xp16ikpj3i88r0k-487312ae.sg1.manus.computer";

export type AuthRuntimeConfig = {
  baseURL: string | { allowedHosts: string[] };
  allowedHosts: string[];
  trustedOrigins: string[];
  cookieAttributes: { sameSite: "none" | "lax"; secure: boolean; httpOnly: true };
  emailDeliveryConfigured: boolean;
  providers: { google: boolean; apple: boolean };
  localHttpMode: boolean;
};

function splitHosts(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map(host => host.trim())
    .filter(Boolean)
    .map(host => {
      if (host.includes("://")) return new URL(host).host.toLowerCase();
      return host.toLowerCase();
    });
}

function hasAll(env: NodeJS.ProcessEnv, names: string[]): boolean {
  return names.every(name => Boolean(env[name]?.trim()));
}

export function resolveAuthRuntimeConfig(env: NodeJS.ProcessEnv = process.env): AuthRuntimeConfig {
  const isProduction = env.NODE_ENV === "production";
  const localHttpMode = env.VITALTRACK_AUTH_LOCAL_HTTP === "true";
  const configuredHosts = splitHosts(env.BETTER_AUTH_ALLOWED_HOSTS);
  const fixedURL = env.BETTER_AUTH_URL?.trim();

  if (fixedURL) configuredHosts.push(new URL(fixedURL).host.toLowerCase());
  if (!isProduction) configuredHosts.push(PREVIEW_AUTH_HOST);
  if (localHttpMode) configuredHosts.push("localhost:3000", "127.0.0.1:3000");

  const allowedHosts = [...new Set(configuredHosts)];
  if (isProduction && !fixedURL && allowedHosts.length === 0) {
    throw new Error("Configure BETTER_AUTH_ALLOWED_HOSTS or BETTER_AUTH_URL for production.");
  }

  const trustedOrigins = allowedHosts.map(host => {
    const local = localHttpMode && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
    return `${local ? "http" : "https"}://${host}`;
  });
  if (fixedURL) trustedOrigins.push(new URL(fixedURL).origin);

  const googleConfigured = hasAll(env, ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]);
  const appleConfigured = hasAll(env, [
    "APPLE_CLIENT_ID",
    "APPLE_TEAM_ID",
    "APPLE_KEY_ID",
    "APPLE_PRIVATE_KEY",
  ]);
  if (appleConfigured) trustedOrigins.push("https://appleid.apple.com");

  const emailDeliveryConfigured = hasAll(env, [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASSWORD",
    "SMTP_FROM",
  ]);

  return {
    baseURL: fixedURL || { allowedHosts },
    allowedHosts,
    trustedOrigins: [...new Set(trustedOrigins)],
    cookieAttributes: localHttpMode
      ? { sameSite: "lax", secure: false, httpOnly: true }
      : { sameSite: "none", secure: true, httpOnly: true },
    emailDeliveryConfigured,
    providers: { google: googleConfigured, apple: appleConfigured },
    localHttpMode,
  };
}
