import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import {
  profiles,
  targetSettings,
  type Profile,
} from "../drizzle/schema";
import {
  calculateRestingEnergy,
  getRestingEnergyInputFromProfile,
  STARTER_MACRO_REFERENCE,
} from "../shared/targets";
import { getDb } from "./db";
import type { ProfileInput, TargetUpdateInput } from "./profile-schemas";
import { createProfilePinHash } from "./profile-security";
import { calculateProfileMacroGrams } from "./profile-targets";

const FORMULA_VERSION = "mifflin-st-jeor-1990";

async function requireDb() {
  const database = await getDb();
  if (!database) throw new Error("Database is not available.");
  return database;
}

function estimateInput(input: ProfileInput) {
  return {
    ageBand: input.ageBand,
    sex: input.sexForEquation,
    heightCm: input.heightCm,
    weightGrams: input.weightKg === null ? null : Math.round(input.weightKg * 1000),
  } as const;
}

function referenceRange(input: ProfileInput): { low: number | null; high: number | null } {
  const estimate = calculateRestingEnergy(estimateInput(input));
  if (estimate.status === "estimate") return { low: estimate.kcal, high: estimate.kcal };
  if (estimate.status === "range") return { low: estimate.lowKcal, high: estimate.highKcal };
  return { low: null, high: null };
}

function profileValues(ownerUserId: string, input: ProfileInput, id = randomUUID()) {
  const pin = createProfilePinHash(input.pin);
  return {
    id,
    ownerUserId,
    displayName: input.displayName,
    ageBand: input.ageBand,
    sexForEquation: input.sexForEquation,
    heightCm: input.heightCm,
    weightGrams: input.weightKg === null ? null : Math.round(input.weightKg * 1000),
    activityLevel: input.activityLevel,
    goal: input.goal,
    dietaryPreferences: input.dietaryPreferences,
    allergies: input.allergies,
    units: input.units,
    language: input.language,
    pinSalt: pin.salt,
    pinHash: pin.hash,
    pinFailedAttempts: 0,
    pinLockedUntil: null,
  };
}

export async function listOwnedProfiles(ownerUserId: string) {
  const database = await requireDb();
  return database
    .select({
      id: profiles.id,
      displayName: profiles.displayName,
      language: profiles.language,
      units: profiles.units,
      onboardingCompletedAt: profiles.onboardingCompletedAt,
    })
    .from(profiles)
    .where(eq(profiles.ownerUserId, ownerUserId))
    .orderBy(desc(profiles.createdAt));
}

export async function getOwnedProfile(profileId: string, ownerUserId: string) {
  const database = await requireDb();
  const rows = await database
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, profileId), eq(profiles.ownerUserId, ownerUserId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function createOwnedProfile(ownerUserId: string, input: ProfileInput) {
  const database = await requireDb();
  const id = randomUUID();
  const profile = profileValues(ownerUserId, input, id);
  const reference = referenceRange(input);

  await database.transaction(async transaction => {
    await transaction.insert(profiles).values(profile);
    await transaction.insert(targetSettings).values({
      profileId: id,
      energyReferenceLowKcal: reference.low,
      energyReferenceHighKcal: reference.high,
      targetCaloriesKcal: null,
      carbohydratePercent: null,
      proteinPercent: null,
      fatPercent: null,
      carbohydratesGrams: null,
      proteinGrams: null,
      fatGrams: null,
      formulaVersion: FORMULA_VERSION,
      isUserEdited: false,
    });
  });
  return id;
}

export async function countOwnedProfiles(ownerUserId: string): Promise<number> {
  const database = await requireDb();
  const rows = await database
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.ownerUserId, ownerUserId));
  return rows.length;
}

export async function getProfileBundle(profileId: string, ownerUserId: string) {
  const database = await requireDb();
  const rows = await database
    .select({ profile: profiles, targets: targetSettings })
    .from(profiles)
    .leftJoin(targetSettings, eq(targetSettings.profileId, profiles.id))
    .where(and(eq(profiles.id, profileId), eq(profiles.ownerUserId, ownerUserId)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;

  const input = getRestingEnergyInputFromProfile(row.profile);
  return {
    profile: {
      id: row.profile.id,
      displayName: row.profile.displayName,
      ageBand: row.profile.ageBand,
      sexForEquation: row.profile.sexForEquation,
      heightCm: row.profile.heightCm,
      weightGrams: row.profile.weightGrams,
      activityLevel: row.profile.activityLevel,
      goal: row.profile.goal,
      dietaryPreferences: row.profile.dietaryPreferences,
      allergies: row.profile.allergies,
      units: row.profile.units,
      language: row.profile.language,
    },
    targets: row.targets,
    energyEstimate: calculateRestingEnergy(input),
  };
}

export async function updateOwnedProfileSettings(
  profileId: string,
  ownerUserId: string,
  settings: { units: "metric" | "imperial"; language: "en" | "es" },
): Promise<void> {
  const database = await requireDb();
  await database
    .update(profiles)
    .set({ ...settings, updatedAt: new Date() })
    .where(and(eq(profiles.id, profileId), eq(profiles.ownerUserId, ownerUserId)));
}

export async function updateOwnedTargets(
  profile: Profile,
  ownerUserId: string,
  input: TargetUpdateInput,
): Promise<void> {
  const database = await requireDb();
  const grams = calculateProfileMacroGrams(profile.ageBand, input);
  const hasAllMacros = input.carbohydratePercent !== null;

  const [existing] = await database
    .select({ profileId: targetSettings.profileId })
    .from(targetSettings)
    .where(eq(targetSettings.profileId, profile.id))
    .limit(1);
  if (!existing) throw new Error("Target settings are not available for this profile.");

  await database
    .update(targetSettings)
    .set({
      targetCaloriesKcal: input.targetCaloriesKcal,
      carbohydratePercent: hasAllMacros ? input.carbohydratePercent : null,
      proteinPercent: hasAllMacros ? input.proteinPercent : null,
      fatPercent: hasAllMacros ? input.fatPercent : null,
      carbohydratesGrams: grams?.carbohydrates ?? null,
      proteinGrams: grams?.protein ?? null,
      fatGrams: grams?.fat ?? null,
      isUserEdited: true,
      updatedAt: new Date(),
    })
    .where(eq(targetSettings.profileId, profile.id));

  void ownerUserId;
}

export { STARTER_MACRO_REFERENCE };
