import { createHmac, randomUUID } from "node:crypto";
import type { Response } from "express";
import { SignJWT, jwtVerify } from "jose";
import { getBetterAuthSecret } from "./auth-secret";
import { resolveAuthRuntimeConfig } from "./auth-runtime";

export const PROFILE_SESSION_COOKIE = "vitaltrack_profile_session";
const ISSUER = "vitaltrack";
const AUDIENCE = "vitaltrack-active-profile";
const MAX_AGE_SECONDS = 8 * 60 * 60;

type ProfileSessionPayload = {
  profileId: string;
  userId: string;
  sessionId: string;
};

function profileSigningKey(): Uint8Array {
  const derived = createHmac("sha256", getBetterAuthSecret())
    .update("vitaltrack/profile-session/v1")
    .digest();
  return new Uint8Array(derived);
}

export async function issueProfileSession(
  response: Response,
  input: ProfileSessionPayload,
): Promise<void> {
  const token = await new SignJWT({ profileId: input.profileId, sessionId: input.sessionId })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setSubject(input.userId)
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(profileSigningKey());

  const cookie = resolveAuthRuntimeConfig().cookieAttributes;
  response.cookie(PROFILE_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: cookie.secure,
    sameSite: cookie.sameSite,
    path: "/",
    maxAge: MAX_AGE_SECONDS * 1000,
  });
}

export function clearProfileSession(response: Response): void {
  const cookie = resolveAuthRuntimeConfig().cookieAttributes;
  response.clearCookie(PROFILE_SESSION_COOKIE, {
    httpOnly: true,
    secure: cookie.secure,
    sameSite: cookie.sameSite,
    path: "/",
  });
}

export async function readProfileSession(
  token: string | undefined,
  expectedUserId: string | null,
  expectedSessionId: string | null,
): Promise<string | null> {
  if (!token || !expectedUserId || !expectedSessionId) return null;
  try {
    const { payload } = await jwtVerify(token, profileSigningKey(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ["HS256"],
    });
    if (
      payload.sub !== expectedUserId ||
      payload.sessionId !== expectedSessionId ||
      typeof payload.profileId !== "string"
    ) {
      return null;
    }
    return payload.profileId;
  } catch {
    return null;
  }
}
