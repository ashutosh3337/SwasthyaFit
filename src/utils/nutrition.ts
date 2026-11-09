import { FoodItem, UnitType, UserProfile } from '../types';

/**
 * Calculates standard adult Body Mass Index (BMI = kg / m²) according to WHO international classifications.
 * Standard WHO Categories:
 * - Underweight: < 18.5
 * - Normal: 18.5–24.9
 * - Overweight: 25.0–29.9
 * - Obesity Class I: 30.0–34.9
 * - Obesity Class II: 35.0–39.9
 * - Obesity Class III: ≥ 40.0
 */
export function calculateBMI(weightKg: number, heightCm: number): {
  bmi: number;
  category: string;
  asianCategory: string;
  color: string;
  status: 'underweight' | 'normal' | 'overweight' | 'obese';
  healthyWeightRangeKg: { min: number; max: number };
} {
  if (!weightKg || !heightCm || heightCm <= 0 || weightKg <= 0) {
    return {
      bmi: 0,
      category: 'Unknown',
      asianCategory: 'Unknown',
      color: '#94a3b8',
      status: 'normal',
      healthyWeightRangeKg: { min: 0, max: 0 },
    };
  }

  const heightM = heightCm / 100;
  const rawBmi = weightKg / (heightM * heightM);
  const bmi = Math.round(rawBmi * 10) / 10;

  // Standard WHO healthy weight range (BMI 18.5 - 24.9)
  const minWeight = Math.round(18.5 * heightM * heightM * 10) / 10;
  const maxWeight = Math.round(24.9 * heightM * heightM * 10) / 10;

  let category = 'Normal';
  let color = '#10b981'; // emerald
  let status: 'underweight' | 'normal' | 'overweight' | 'obese' = 'normal';

  // Standard WHO Adult Classifications
  if (bmi < 18.5) {
    category = 'Underweight';
    color = '#38bdf8'; // sky blue
    status = 'underweight';
  } else if (bmi < 25.0) {
    category = 'Normal';
    color = '#10b981'; // emerald
    status = 'normal';
  } else if (bmi < 30.0) {
    category = 'Overweight';
    color = '#f59e0b'; // amber
    status = 'overweight';
  } else if (bmi < 35.0) {
    category = 'Obesity Class I';
    color = '#f97316'; // orange
    status = 'obese';
  } else if (bmi < 40.0) {
    category = 'Obesity Class II';
    color = '#ef4444'; // red
    status = 'obese';
  } else {
    category = 'Obesity Class III';
    color = '#b91c1c'; // crimson
    status = 'obese';
  }

  // Optional Asian-Indian consensus interpretation
  let asianCategory = 'Normal';
  if (bmi < 18.5) {
    asianCategory = 'Underweight';
  } else if (bmi < 23.0) {
    asianCategory = 'Healthy (Asian consensus)';
  } else if (bmi < 25.0) {
    asianCategory = 'Increased Risk / Overweight (Asian)';
  } else if (bmi < 30.0) {
    asianCategory = 'High Risk / Obese Class I (Asian)';
  } else {
    asianCategory = 'High Risk / Obese Class II+ (Asian)';
  }

  return {
    bmi,
    category,
    asianCategory,
    color,
    status,
    healthyWeightRangeKg: { min: minWeight, max: maxWeight },
  };
}

/**
 * Calculates Basal Metabolic Rate using Mifflin-St Jeor formula
 */
export function calculateBMR(
  gender: 'male' | 'female' | 'other',
  weightKg: number,
  heightCm: number,
  age: number
): number {
  if (!weightKg || !heightCm || !age) return 1600;
  if (gender === 'male') {
    return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + 5);
  } else if (gender === 'female') {
    return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age - 161);
  }
  // Other / non-binary: average
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age - 78);
}

/**
 * Total Daily Energy Expenditure based on physical activity level
 */
export function calculateTDEE(
  bmr: number,
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active'
): number {
  const multipliers: Record<string, number> = {
    sedentary: 1.2,
    lightly_active: 1.375,
    moderately_active: 1.55,
    very_active: 1.725,
  };
  return Math.round(bmr * (multipliers[activityLevel] || 1.375));
}

/**
 * Auto-calculates healthy recommended targets
 */
export function calculateRecommendedTargets(profile: {
  gender: 'male' | 'female' | 'other';
  age: number;
  weightKg: number;
  heightCm: number;
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  goalType: 'lose' | 'maintain' | 'gain';
  targetPaceKgPerWeek?: number;
  dietaryPreference?: string;
}): {
  calorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  fiberTargetG: number;
  waterTargetMl: number;
  tdee: number;
  bmr: number;
} {
  const bmr = calculateBMR(profile.gender, profile.weightKg, profile.heightCm, profile.age);
  const tdee = calculateTDEE(bmr, profile.activityLevel);

  let targetCalories = tdee;
  const pace = profile.targetPaceKgPerWeek ?? 0.5;

  if (profile.goalType === 'lose') {
    // 0.5 kg loss per week is ~500 kcal deficit/day
    const deficit = Math.round((pace / 0.5) * 500);
    // Safe floor of 1200 kcal for women, 1500 for men
    const floor = profile.gender === 'female' ? 1200 : 1400;
    targetCalories = Math.max(floor, tdee - deficit);
  } else if (profile.goalType === 'gain') {
    // Clean lean surplus of 300 - 450 kcal
    targetCalories = tdee + Math.round((pace / 0.5) * 350);
  }

  // Protein targets: 1.6g to 2.0g per kg of bodyweight for active individuals / fitness
  let proteinPerKg = 1.6;
  if (profile.goalType === 'gain') proteinPerKg = 1.8;
  if (profile.dietaryPreference === 'vegetarian' || profile.dietaryPreference === 'jain') {
    proteinPerKg = Math.max(1.4, Math.min(proteinPerKg, 1.8));
  }
  const proteinTargetG = Math.round(profile.weightKg * proteinPerKg);

  // Fat target: ~25-30% of total daily calories (9 kcal per g fat)
  const fatCalories = targetCalories * 0.25;
  const fatTargetG = Math.round(fatCalories / 9);

  // Carbs: Remaining calories (4 kcal per g carb, 4 kcal per g protein)
  const proteinCalories = proteinTargetG * 4;
  const remainingCalories = Math.max(0, targetCalories - (proteinCalories + fatCalories));
  const carbsTargetG = Math.round(remainingCalories / 4);

  // Daily fiber target (ICMR recommends 30-40g for Indian diets)
  const fiberTargetG = 32;

  // Water: ~35ml per kg body weight + exercise buffer
  const waterTargetMl = Math.max(2500, Math.round((profile.weightKg * 35) / 250) * 250);

  return {
    calorieTarget: Math.round(targetCalories),
    proteinTargetG,
    carbsTargetG,
    fatTargetG,
    fiberTargetG,
    waterTargetMl,
    tdee,
    bmr,
  };
}

/**
 * Returns the gram equivalent of a food for a given unit and quantity
 */
export function getGramsForQuantity(food: FoodItem, quantity: number, unit: UnitType): number {
  if (unit === 'g' || unit === 'ml') {
    return quantity;
  }

  const foundConversion = food.servingConversions.find((c) => c.unit === unit);
  if (foundConversion) {
    return Math.round(quantity * foundConversion.grams);
  }

  // Fallback defaults for common household units if not explicitly configured
  const standardFallbacks: Record<string, number> = {
    piece: 50,
    katori: 150,
    bowl: 250,
    cup: 200,
    glass: 250,
    plate: 300,
    roti: 35,
    tbsp: 15,
    tsp: 5,
    scoop: 32,
  };

  const perUnitGrams = standardFallbacks[unit] ?? food.baseWeightG;
  return Math.round(quantity * perUnitGrams);
}

/**
 * Converts a quantity from one unit to another for a given food
 */
export function convertUnits(
  food: FoodItem,
  quantity: number,
  fromUnit: UnitType,
  toUnit: UnitType
): number {
  if (fromUnit === toUnit) return quantity;

  // First convert to grams
  const grams = getGramsForQuantity(food, quantity, fromUnit);

  // Then convert grams to target unit
  if (toUnit === 'g' || toUnit === 'ml') {
    return Math.round(grams);
  }

  const targetConversion = food.servingConversions.find((c) => c.unit === toUnit);
  if (targetConversion && targetConversion.grams > 0) {
    return Math.round((grams / targetConversion.grams) * 10) / 10;
  }

  const standardFallbacks: Record<string, number> = {
    piece: 50,
    katori: 150,
    bowl: 250,
    cup: 200,
    glass: 250,
    plate: 300,
    roti: 35,
    tbsp: 15,
    tsp: 5,
    scoop: 32,
  };

  const perUnitGrams = standardFallbacks[toUnit] ?? food.baseWeightG;
  return Math.round((grams / perUnitGrams) * 10) / 10;
}

/**
 * Calculates exact nutrition for food, quantity, and unit
 */
export function calculateFoodNutrition(
  food: FoodItem,
  quantity: number,
  unit: UnitType
): {
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
} {
  const grams = getGramsForQuantity(food, quantity, unit);
  const ratio = grams / food.baseWeightG;

  return {
    grams,
    calories: Math.round(ratio * food.calories),
    protein: Math.round(ratio * food.protein * 10) / 10,
    carbs: Math.round(ratio * food.carbs * 10) / 10,
    fat: Math.round(ratio * food.fat * 10) / 10,
    fiber: Math.round(ratio * food.fiber * 10) / 10,
  };
}

/**
 * Height conversions
 */
export function feetInchesToCm(feet: number, inches: number): number {
  const totalInches = feet * 12 + inches;
  return Math.round(totalInches * 2.54);
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return { feet, inches };
}

/**
 * Weight conversions
 */
export function kgToLbs(kg: number): number {
  return Math.round(kg * 2.20462 * 10) / 10;
}

export function lbsToKg(lbs: number): number {
  return Math.round((lbs / 2.20462) * 10) / 10;
}

/**
 * Format date to YYYY-MM-DD
 */
export function formatDateKey(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Friendly readable date format
 */
export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date();
  const todayStr = formatDateKey(today);

  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const yesterdayStr = formatDateKey(yesterday);

  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const tomorrowStr = formatDateKey(tomorrow);

  if (dateStr === todayStr) return 'Today';
  if (dateStr === yesterdayStr) return 'Yesterday';
  if (dateStr === tomorrowStr) return 'Tomorrow';

  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}
