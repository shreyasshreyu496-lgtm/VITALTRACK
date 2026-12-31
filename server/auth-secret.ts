import { randomBytes } from "node:crypto";

let ephemeralDevelopmentSecret: string | undefined;

export function getBetterAuthSecret(env: NodeJS.ProcessEnv = process.env): string {
  const configured = env.BETTER_AUTH_SECRET?.trim();
  if (configured) {
    if (Buffer.byteLength(configured, "utf8") < 32) {
      throw new Error("BETTER_AUTH_SECRET must contain at least 32 bytes.");
    }
    return configured;
  }

  if (env.NODE_ENV === "production") {
    throw new Error("BETTER_AUTH_SECRET must be configured through protected environment settings.");
  }

  // Preview remains a real Better Auth implementation; this temporary process
  // key only means sessions are invalidated if the development process restarts.
  if (!ephemeralDevelopmentSecret) {
    ephemeralDevelopmentSecret = randomBytes(32).toString("base64url");
  }
  return ephemeralDevelopmentSecret;
}
