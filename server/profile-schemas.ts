import { z } from "zod";

export const ageBands = [
  "under_19",
  "19_30",
  "31_45",
  "46_64",
  "65_78",
  "over_78",
  "skip",
] as const;

export const profileInputSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  ageBand: z.enum(ageBands).nullable(),
  sexForEquation: z.enum(["female", "male"]).nullable(),
  heightCm: z.number().int().min(100).max(250).nullable(),
  weightKg: z.number().min(25).max(350).nullable(),
  activityLevel: z.enum(["sedentary", "light", "moderate", "high", "athlete"]).nullable(),
  goal: z.enum(["maintain", "improve_fitness", "lose_weight", "gain_weight", "manage_health"]).nullable(),
  dietaryPreferences: z.string().trim().max(2000).nullable(),
  allergies: z.string().trim().max(2000).nullable(),
  units: z.enum(["metric", "imperial"]),
  language: z.enum(["en", "es"]),
  pin: z.string().regex(/^\d{6}$/, "Profile PIN must contain six digits."),
});

export const targetUpdateSchema = z.object({
  targetCaloriesKcal: z.number().int().min(500).max(10000).nullable(),
  carbohydratePercent: z.number().int().min(0).max(100).nullable(),
  proteinPercent: z.number().int().min(0).max(100).nullable(),
  fatPercent: z.number().int().min(0).max(100).nullable(),
});

export const profileSettingsSchema = z.object({
  units: z.enum(["metric", "imperial"]),
  language: z.enum(["en", "es"]),
});

export type ProfileInput = z.infer<typeof profileInputSchema>;
export type TargetUpdateInput = z.infer<typeof targetUpdateSchema>;
