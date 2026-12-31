import { describe, expect, it } from "vitest";
import { PREVIEW_AUTH_HOST, resolveAuthRuntimeConfig } from "./auth-runtime";

describe("VitalTrack auth runtime configuration", () => {
  it("defaults to the known HTTPS Preview host and cross-site secure cookies", () => {
    const config = resolveAuthRuntimeConfig({ NODE_ENV: "development" });
    expect(config.allowedHosts).toContain(PREVIEW_AUTH_HOST);
    expect(config.trustedOrigins).toContain(`https://${PREVIEW_AUTH_HOST}`);
    expect(config.cookieAttributes).toEqual({ sameSite: "none", secure: true, httpOnly: true });
    expect(config.providers).toEqual({ google: false, apple: false });
    expect(config.emailDeliveryConfigured).toBe(false);
  });

  it("enables plain HTTP cookies only through the explicit local development switch", () => {
    const config = resolveAuthRuntimeConfig({
      NODE_ENV: "development",
      VITALTRACK_AUTH_LOCAL_HTTP: "true",
    });
    expect(config.cookieAttributes).toEqual({ sameSite: "lax", secure: false, httpOnly: true });
    expect(config.trustedOrigins).toContain("http://localhost:3000");
    expect(config.trustedOrigins).toContain("http://127.0.0.1:3000");
  });

  it("normalizes and allowlists only explicitly configured production hosts", () => {
    const config = resolveAuthRuntimeConfig({
      NODE_ENV: "production",
      BETTER_AUTH_ALLOWED_HOSTS: "https://app.example.com,api.example.com",
    });
    expect(config.allowedHosts).toEqual(["app.example.com", "api.example.com"]);
    expect(config.trustedOrigins).toEqual(["https://app.example.com", "https://api.example.com"]);
  });

  it("requires an explicit production host or fixed base URL", () => {
    expect(() => resolveAuthRuntimeConfig({ NODE_ENV: "production" })).toThrow(
      "Configure BETTER_AUTH_ALLOWED_HOSTS or BETTER_AUTH_URL",
    );
    expect(
      resolveAuthRuntimeConfig({ NODE_ENV: "production", BETTER_AUTH_URL: "https://app.example.com" })
        .trustedOrigins,
    ).toContain("https://app.example.com");
  });

  it("reports social and mail availability only when all required settings exist", () => {
    const config = resolveAuthRuntimeConfig({
      NODE_ENV: "development",
      GOOGLE_CLIENT_ID: "client-id",
      GOOGLE_CLIENT_SECRET: "client-secret",
      APPLE_CLIENT_ID: "service-id",
      APPLE_TEAM_ID: "team-id",
      APPLE_KEY_ID: "key-id",
      APPLE_PRIVATE_KEY: "private-key",
      SMTP_HOST: "smtp.example.com",
      SMTP_PORT: "587",
      SMTP_USER: "user",
      SMTP_PASSWORD: "password",
      SMTP_FROM: "VitalTrack <wellness@example.com>",
    });
    expect(config.providers).toEqual({ google: true, apple: true });
    expect(config.emailDeliveryConfigured).toBe(true);
    expect(config.trustedOrigins).toContain("https://appleid.apple.com");
  });
});
