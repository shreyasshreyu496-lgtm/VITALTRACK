import { describe, expect, it } from "vitest";
import {
  calculateMacroGrams,
  calculateRestingEnergy,
  validateAdultMacroPercentages,
} from "./targets";

describe("Mifflin–St Jeor reference estimate", () => {
  const base = {
    ageBand: "19_30" as const,
    heightCm: 175,
    weightGrams: 70_000,
  };

  it("uses the midpoint of an adult age band and the selected equation coefficient", () => {
    expect(calculateRestingEnergy({ ...base, sex: "male" })).toMatchObject({
      status: "estimate",
      kcal: 1676,
    });
    expect(calculateRestingEnergy({ ...base, sex: "female" })).toMatchObject({
      status: "estimate",
      kcal: 1510,
    });
  });

  it("shows both equation results when sex is skipped rather than choosing silently", () => {
    expect(calculateRestingEnergy({ ...base, sex: null })).toMatchObject({
      status: "range",
      lowKcal: 1510,
      highKcal: 1676,
    });
  });

  it("does not estimate for under-19, over-78, skipped age, or missing measurements", () => {
    expect(calculateRestingEnergy({ ...base, ageBand: "under_19", sex: "female" })).toMatchObject({
      status: "unavailable",
      reason: "age",
    });
    expect(calculateRestingEnergy({ ...base, ageBand: "over_78", sex: "female" })).toMatchObject({
      status: "unavailable",
      reason: "age",
    });
    expect(calculateRestingEnergy({ ...base, ageBand: "skip", sex: "female" })).toMatchObject({
      status: "unavailable",
      reason: "age",
    });
    expect(calculateRestingEnergy({ ...base, heightCm: null, sex: "female" })).toMatchObject({
      status: "unavailable",
      reason: "measurements",
    });
  });

  it("rejects implausible input ranges instead of returning an estimate", () => {
    expect(calculateRestingEnergy({ ...base, weightGrams: 1_000, sex: "male" })).toMatchObject({
      status: "unavailable",
      reason: "out_of_range",
    });
  });
});

describe("editable macro reference conversion", () => {
  it("converts energy shares into approximate grams using 4/4/9 kcal per gram", () => {
    expect(
      calculateMacroGrams(2000, { carbohydrates: 50, protein: 20, fat: 30 }),
    ).toEqual({ carbohydrates: 250, protein: 100, fat: 67 });
  });

  it("accepts only an adult-range split that totals 100 percent", () => {
    expect(validateAdultMacroPercentages({ carbohydrates: 50, protein: 20, fat: 30 })).toBe(true);
    expect(validateAdultMacroPercentages({ carbohydrates: 40, protein: 30, fat: 30 })).toBe(false);
    expect(validateAdultMacroPercentages({ carbohydrates: 50, protein: 20, fat: 25 })).toBe(false);
    expect(() => calculateMacroGrams(2000, { carbohydrates: 40, protein: 30, fat: 30 })).toThrow(RangeError);
  });
});
