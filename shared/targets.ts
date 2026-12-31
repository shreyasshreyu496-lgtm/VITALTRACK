export type AgeBand =
  | "under_19"
  | "19_30"
  | "31_45"
  | "46_64"
  | "65_78"
  | "over_78"
  | "skip";

export type EquationSex = "female" | "male" | null;

export type RestingEnergyInput = {
  ageBand: AgeBand | null;
  sex: EquationSex;
  heightCm: number | null;
  weightGrams: number | null;
};

export type RestingEnergyEstimate =
  | { status: "unavailable"; reason: "age" | "measurements" | "out_of_range" }
  | { status: "estimate"; kcal: number; formula: string }
  | { status: "range"; lowKcal: number; highKcal: number; formula: string };

const AGE_MIDPOINTS: Partial<Record<AgeBand, number>> = {
  "19_30": 24.5,
  "31_45": 38,
  "46_64": 55,
  "65_78": 71.5,
};

const MIN_HEIGHT_CM = 100;
const MAX_HEIGHT_CM = 250;
const MIN_WEIGHT_GRAMS = 25_000;
const MAX_WEIGHT_GRAMS = 350_000;

function calculateForSex(
  ageYears: number,
  heightCm: number,
  weightKg: number,
  sex: Exclude<EquationSex, null>,
): number {
  const coefficient = sex === "male" ? 5 : -161;
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * ageYears + coefficient);
}

/**
 * Estimates resting energy only; it is not total daily energy or a prescription.
 * The age-band midpoint is explicit, and no equation is selected when sex is skipped.
 */
export function calculateRestingEnergy(input: RestingEnergyInput): RestingEnergyEstimate {
  if (!input.ageBand || input.ageBand === "skip") {
    return { status: "unavailable", reason: "age" };
  }

  const ageYears = AGE_MIDPOINTS[input.ageBand];
  if (ageYears === undefined) {
    return { status: "unavailable", reason: "age" };
  }

  if (input.heightCm === null || input.weightGrams === null) {
    return { status: "unavailable", reason: "measurements" };
  }

  if (
    !Number.isFinite(input.heightCm) ||
    !Number.isFinite(input.weightGrams) ||
    input.heightCm < MIN_HEIGHT_CM ||
    input.heightCm > MAX_HEIGHT_CM ||
    input.weightGrams < MIN_WEIGHT_GRAMS ||
    input.weightGrams > MAX_WEIGHT_GRAMS
  ) {
    return { status: "unavailable", reason: "out_of_range" };
  }

  const weightKg = input.weightGrams / 1000;
  const formula = "10 × weight(kg) + 6.25 × height(cm) − 5 × age(years) + coefficient";

  if (input.sex) {
    return {
      status: "estimate",
      kcal: calculateForSex(ageYears, input.heightCm, weightKg, input.sex),
      formula,
    };
  }

  const female = calculateForSex(ageYears, input.heightCm, weightKg, "female");
  const male = calculateForSex(ageYears, input.heightCm, weightKg, "male");
  return {
    status: "range",
    lowKcal: Math.min(female, male),
    highKcal: Math.max(female, male),
    formula,
  };
}

export type MacroPercentages = {
  carbohydrates: number;
  protein: number;
  fat: number;
};

export type MacroGrams = {
  carbohydrates: number;
  protein: number;
  fat: number;
};

export const ADULT_AMDR = {
  carbohydrates: { min: 45, max: 65 },
  protein: { min: 10, max: 35 },
  fat: { min: 20, max: 35 },
} as const;

export const STARTER_MACRO_REFERENCE: MacroPercentages = {
  carbohydrates: 50,
  protein: 20,
  fat: 30,
};

export function validateAdultMacroPercentages(percentages: MacroPercentages): boolean {
  const values = [percentages.carbohydrates, percentages.protein, percentages.fat];
  if (values.some(value => !Number.isInteger(value) || value < 0 || value > 100)) {
    return false;
  }

  return (
    percentages.carbohydrates + percentages.protein + percentages.fat === 100 &&
    percentages.carbohydrates >= ADULT_AMDR.carbohydrates.min &&
    percentages.carbohydrates <= ADULT_AMDR.carbohydrates.max &&
    percentages.protein >= ADULT_AMDR.protein.min &&
    percentages.protein <= ADULT_AMDR.protein.max &&
    percentages.fat >= ADULT_AMDR.fat.min &&
    percentages.fat <= ADULT_AMDR.fat.max
  );
}

/** Converts energy percentages into approximate grams (4 kcal/g carbs/protein, 9 kcal/g fat). */
export function calculateMacroGrams(
  caloriesKcal: number,
  percentages: MacroPercentages,
): MacroGrams {
  if (!Number.isInteger(caloriesKcal) || caloriesKcal <= 0) {
    throw new RangeError("Calories must be a positive whole number.");
  }
  if (!validateAdultMacroPercentages(percentages)) {
    throw new RangeError("Macro percentages must total 100 and be within adult AMDR ranges.");
  }

  return {
    carbohydrates: Math.round((caloriesKcal * percentages.carbohydrates) / 100 / 4),
    protein: Math.round((caloriesKcal * percentages.protein) / 100 / 4),
    fat: Math.round((caloriesKcal * percentages.fat) / 100 / 9),
  };
}

export function getRestingEnergyInputFromProfile(profile: {
  ageBand: string | null;
  sexForEquation: string | null;
  heightCm: number | null;
  weightGrams: number | null;
}): RestingEnergyInput {
  const ageBand = [
    "under_19",
    "19_30",
    "31_45",
    "46_64",
    "65_78",
    "over_78",
    "skip",
  ].includes(profile.ageBand ?? "")
    ? (profile.ageBand as AgeBand)
    : null;
  const sex = profile.sexForEquation === "female" || profile.sexForEquation === "male"
    ? profile.sexForEquation
    : null;

  return {
    ageBand,
    sex,
    heightCm: profile.heightCm,
    weightGrams: profile.weightGrams,
  };
}
