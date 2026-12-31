import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from "@shared/const";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";
import { getOwnedProfile } from "../profile-service";

const t = initTRPC.context<TrpcContext>().create({ transformer: superjson });

export const router = t.router;
export const publicProcedure = t.procedure;

const requireUser = t.middleware(async ({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }
  return next({ ctx: { ...ctx, user: ctx.user } });
});

export const protectedProcedure = t.procedure.use(requireUser);

const requireActiveProfile = t.middleware(async ({ ctx, next }) => {
  if (!ctx.user || !ctx.activeProfileId) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Select a profile to continue." });
  }
  const profile = await getOwnedProfile(ctx.activeProfileId, ctx.user.id);
  if (!profile) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Select a profile to continue." });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
      activeProfileId: profile.id,
      activeProfile: profile,
    },
  });
});

export const activeProfileProcedure = t.procedure.use(requireActiveProfile);

// System-only procedures remain fail-closed; app account IDs never inherit the
// legacy Manus `users.role` or team role.
export const adminProcedure = t.procedure.use(
  t.middleware(async ({ ctx, next }) => {
    const configuredAdminId = process.env.VITALTRACK_ADMIN_USER_ID;
    if (!ctx.user || !configuredAdminId || ctx.user.id !== configuredAdminId) {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }
    return next({ ctx: { ...ctx, user: ctx.user } });
  }),
);
