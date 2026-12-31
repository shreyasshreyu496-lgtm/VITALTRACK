import {
  calculateMacroGrams,
  validateAdultMacroPercentages,
  type MacroPercentages,
  type MacroGrams,
} from "../shared/targets";
import type { TargetUpdateInput } from "./profile-schemas";

const ADULT_REFERENCE_AGE_BANDS = new Set(["19_30", "31_45", "46_64", "65_78"]);

/** Enforces all-or-none macros, adult-only reference bands, and AMDR totals/ranges. */
export function calculateProfileMacroGrams(
  ageBand: string | null,
  input: TargetUpdateInput,
): MacroGrams | null {
  const values = [input.carbohydratePercent, input.proteinPercent, input.fatPercent];
  const hasSome = values.some(value => value !== null);
  const hasAll = values.every(value => value !== null);

  if (hasSome && !hasAll) {
    throw new RangeError("Enter all three macro percentages or leave all three blank.");
  }
  if (!hasAll) return null;
  if (!ageBand || !ADULT_REFERENCE_AGE_BANDS.has(ageBand)) {
    throw new RangeError("Adult macro reference ranges are not applied to this age selection.");
  }

  const percentages: MacroPercentages = {
    carbohydrates: input.carbohydratePercent!,
    protein: input.proteinPercent!,
    fat: input.fatPercent!,
  };
  if (!validateAdultMacroPercentages(percentages)) {
    throw new RangeError("Macro percentages must be within adult AMDR ranges and total 100%.");
  }
  if (input.targetCaloriesKcal === null) return null;
  return calculateMacroGrams(input.targetCaloriesKcal, percentages);
}
