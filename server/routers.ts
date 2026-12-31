import { randomUUID } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { profiles } from "../drizzle/schema";
import { getDb } from "./db";
import { systemRouter } from "./_core/systemRouter";
import { activeProfileProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  countOwnedProfiles,
  createOwnedProfile,
  getOwnedProfile,
  getProfileBundle,
  listOwnedProfiles,
  updateOwnedProfileSettings,
  updateOwnedTargets,
} from "./profile-service";
import { profileInputSchema, profileSettingsSchema, targetUpdateSchema } from "./profile-schemas";
import { verifyProfilePin } from "./profile-security";
import { clearProfileSession, issueProfileSession } from "./profile-session";

const activateSingleSchema = z.object({ profileId: z.string().uuid() });
const activateSchema = z.object({
  profileId: z.string().uuid(),
  pin: z.string().regex(/^\d{6}$/),
});

async function createAndActivateProfile(
  ctx: {
    user: { id: string };
    sessionId: string | null;
    res: Parameters<typeof issueProfileSession>[0];
  },
  input: Parameters<typeof createOwnedProfile>[1],
) {
  if (!ctx.sessionId) throw new TRPCError({ code: "UNAUTHORIZED" });
  const profileId = await createOwnedProfile(ctx.user.id, input);
  await issueProfileSession(ctx.res, {
    userId: ctx.user.id,
    sessionId: ctx.sessionId,
    profileId,
  });
  return { profileId };
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(({ ctx }) => ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      clearProfileSession(ctx.res);
      return { success: true } as const;
    }),
  }),
  profiles: router({
    list: protectedProcedure.query(({ ctx }) => listOwnedProfiles(ctx.user.id)),
    current: protectedProcedure.query(async ({ ctx }) => {
      if (!ctx.activeProfileId) return null;
      const profile = await getOwnedProfile(ctx.activeProfileId, ctx.user.id);
      return profile ? { id: profile.id, displayName: profile.displayName } : null;
    }),
    getActive: activeProfileProcedure.query(({ ctx }) =>
      getProfileBundle(ctx.activeProfileId, ctx.user.id),
    ),
    onboard: protectedProcedure
      .input(profileInputSchema)
      .mutation(async ({ ctx, input }) => {
        if (await countOwnedProfiles(ctx.user.id)) {
          throw new TRPCError({ code: "CONFLICT", message: "A profile already exists for this account." });
        }
        return createAndActivateProfile(ctx, input);
      }),
    create: activeProfileProcedure
      .input(profileInputSchema)
      .mutation(({ ctx, input }) => createAndActivateProfile(ctx, input)),
    activateSingle: protectedProcedure
      .input(activateSingleSchema)
      .mutation(async ({ ctx, input }) => {
        if (!ctx.sessionId) throw new TRPCError({ code: "UNAUTHORIZED" });
        const owned = await listOwnedProfiles(ctx.user.id);
        if (owned.length !== 1 || owned[0].id !== input.profileId) {
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "A profile PIN is required to switch profiles.",
          });
        }
        await issueProfileSession(ctx.res, {
          userId: ctx.user.id,
          sessionId: ctx.sessionId,
          profileId: owned[0].id,
        });
        return { profileId: owned[0].id };
      }),
    activate: protectedProcedure
      .input(activateSchema)
      .mutation(async ({ ctx, input }) => {
        if (!ctx.sessionId) throw new TRPCError({ code: "UNAUTHORIZED" });
        const profile = await getOwnedProfile(input.profileId, ctx.user.id);
        if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "Profile not found." });

        const now = new Date();
        if (profile.pinLockedUntil && profile.pinLockedUntil > now) {
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Unable to verify profile PIN." });
        }
        const database = await getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        if (!verifyProfilePin(input.pin, profile.pinSalt, profile.pinHash)) {
          const attempts = profile.pinFailedAttempts + 1;
          await database
            .update(profiles)
            .set({
              pinFailedAttempts: attempts,
              pinLockedUntil: attempts >= 5 ? new Date(now.getTime() + 15 * 60 * 1000) : null,
            })
            .where(and(eq(profiles.id, profile.id), eq(profiles.ownerUserId, ctx.user.id)));
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Unable to verify profile PIN." });
        }

        await database
          .update(profiles)
          .set({ pinFailedAttempts: 0, pinLockedUntil: null })
          .where(and(eq(profiles.id, profile.id), eq(profiles.ownerUserId, ctx.user.id)));
        await issueProfileSession(ctx.res, {
          userId: ctx.user.id,
          sessionId: ctx.sessionId,
          profileId: profile.id,
        });
        return { profileId: profile.id };
      }),
    updateSettings: activeProfileProcedure
      .input(profileSettingsSchema)
      .mutation(({ ctx, input }) =>
        updateOwnedProfileSettings(ctx.activeProfileId, ctx.user.id, input),
      ),
    updateTargets: activeProfileProcedure
      .input(targetUpdateSchema)
      .mutation(async ({ ctx, input }) => {
        try {
          await updateOwnedTargets(ctx.activeProfile, ctx.user.id, input);
          return { success: true } as const;
        } catch (error) {
          if (error instanceof RangeError) {
            throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
          }
          throw error;
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
void randomUUID;
