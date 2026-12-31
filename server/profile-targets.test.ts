import { describe, expect, it } from "vitest";
import { calculateProfileMacroGrams } from "./profile-targets";

type MacroTargetInput = {
  targetCaloriesKcal: number | null;
  carbohydratePercent: number | null;
  proteinPercent: number | null;
  fatPercent: number | null;
};

const split: MacroTargetInput = {
  carbohydratePercent: 50,
  proteinPercent: 20,
  fatPercent: 30,
  targetCaloriesKcal: 2000,
};

function input(overrides: Partial<MacroTargetInput> = {}): MacroTargetInput {
  return { ...split, ...overrides };
}

describe("profile macro target validation", () => {
  it("converts a valid adult split to approximate grams per day", () => {
    expect(calculateProfileMacroGrams("19_30", input())).toEqual({
      carbohydrates: 250,
      protein: 100,
      fat: 67,
    });
  });

  it("rejects partial, out-of-range, and non-100-percent splits", () => {
    expect(() => calculateProfileMacroGrams("31_45", input({ fatPercent: null }))).toThrow(RangeError);
    expect(() => calculateProfileMacroGrams("31_45", input({ carbohydratePercent: 40 }))).toThrow(RangeError);
    expect(() => calculateProfileMacroGrams("31_45", input({ fatPercent: 25 }))).toThrow(RangeError);
  });

  it("does not apply adult macro ranges to younger, older, or skipped age bands", () => {
    expect(() => calculateProfileMacroGrams("under_19", input())).toThrow(RangeError);
    expect(() => calculateProfileMacroGrams("over_78", input())).toThrow(RangeError);
    expect(() => calculateProfileMacroGrams("skip", input())).toThrow(RangeError);
  });

  it("validates the split even when the user has not set a calorie target", () => {
    expect(calculateProfileMacroGrams("65_78", input({ targetCaloriesKcal: null }))).toBeNull();
    expect(() => calculateProfileMacroGrams("65_78", input({ targetCaloriesKcal: null, proteinPercent: 30 }))).toThrow(RangeError);
  });

  it("allows a manual calorie target without macro percentages", () => {
    expect(calculateProfileMacroGrams("under_19", input({
      carbohydratePercent: null,
      proteinPercent: null,
      fatPercent: null,
    }))).toBeNull();
  });
});
