import { fromNodeHeaders } from "better-auth/node";
import { parse as parseCookie } from "cookie";
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { auth, type VitalTrackAuthUser } from "../auth";
import { PROFILE_SESSION_COOKIE, readProfileSession } from "../profile-session";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: VitalTrackAuthUser | null;
  sessionId: string | null;
  activeProfileId: string | null;
};

export async function createContext(
  opts: CreateExpressContextOptions,
): Promise<TrpcContext> {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(opts.req.headers),
    });
    const user = session?.user ?? null;
    const sessionId = session?.session.id ?? null;
    const cookies = parseCookie(opts.req.headers.cookie ?? "");
    const activeProfileId = await readProfileSession(
      cookies[PROFILE_SESSION_COOKIE],
      user?.id ?? null,
      sessionId,
    );

    return {
      req: opts.req,
      res: opts.res,
      user,
      sessionId,
      activeProfileId,
    };
  } catch {
    // Public procedures continue without a session; protected procedures fail closed.
    return {
      req: opts.req,
      res: opts.res,
      user: null,
      sessionId: null,
      activeProfileId: null,
    };
  }
}
