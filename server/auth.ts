import { betterAuth } from "better-auth";
import { getDb } from "./db";
import { createAuthOptions } from "./auth-options";

const database = await getDb();
if (!database) {
  throw new Error("DATABASE_URL is required to initialize VitalTrack authentication.");
}

export const auth = betterAuth(createAuthOptions(database));
export type VitalTrackAuthSession = typeof auth.$Infer.Session;
export type VitalTrackAuthUser = typeof auth.$Infer.Session.user;
