export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type UnitType = 'g' | 'ml' | 'piece' | 'katori' | 'bowl' | 'cup' | 'glass' | 'plate' | 'roti' | 'tbsp' | 'tsp' | 'scoop';

export interface ServingConversion {
  unit: UnitType;
  grams: number; // weight equivalent in grams or ml
  label: string; // e.g. "1 Katori (150g)"
}

export interface FoodItem {
  id: string;
  name: string;
  hindiName?: string;
  marathiName?: string;
  aliases?: string[];
  category: 'breads' | 'rice' | 'dals' | 'sabzi' | 'curry' | 'south_indian' | 'snacks' | 'sweets' | 'dairy' | 'beverages' | 'protein' | 'fruits' | 'custom' | string;
  region?: 'North Indian' | 'South Indian' | 'Pan-Indian' | 'Street Food' | 'Global' | 'Beverage' | 'Maharashtrian' | string;
  isVegetarian: boolean;
  isVegan?: boolean;
  isCustom?: boolean;
  baseWeightG: number; // standard base is usually 100g or 1 piece
  defaultUnit: UnitType;
  calories: number; // per baseWeightG
  protein: number;  // g
  carbs: number;    // g
  fat: number;      // g
  fiber: number;    // g
  servingConversions: ServingConversion[];
  source?: 'IFCT 2017' | 'USDA' | 'Open Food Facts' | 'SwasthyaFit Verified' | 'User Custom' | string;
  status?: 'raw' | 'cooked' | 'packaged';
  brand?: string;
  barcode?: string;
  accuracy?: 'verified' | 'packaged' | 'calculated' | 'estimated';
}

export interface LoggedMealItem {
  id: string;
  foodId: string;
  name: string;
  hindiName?: string;
  mealType: MealType;
  quantity: number;
  unit: UnitType;
  grams: number; // calculated actual grams
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  timestamp: string; // ISO string or HH:MM
}

export interface DayLog {
  date: string; // YYYY-MM-DD
  meals: LoggedMealItem[];
  waterMl: number; // water intake in ml
  steps: number;   // step count
  notes?: string;
}

export interface UserProfile {
  uid?: string;
  email?: string;
  photoURL?: string | null;
  updatedAt?: string;
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  heightCm: number;
  heightUnit: 'cm' | 'ft_in';
  heightFt?: number;
  heightIn?: number;
  weightKg: number;
  weightUnit: 'kg' | 'lbs';
  goalWeightKg: number;
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  goalType: 'lose' | 'maintain' | 'gain';
  targetPaceKgPerWeek: number; // 0.25, 0.5, 0.75, 1.0
  calorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  fiberTargetG: number;
  waterTargetMl: number;
  stepTarget: number;
  dietaryPreference: 'vegetarian' | 'eggetarian' | 'non_vegetarian' | 'jain' | 'vegan';
  isOnboarded: boolean;
  theme: 'dark' | 'light';
  favorites: string[]; // food item IDs
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  notes?: string;
}

export interface BodyMeasurements {
  waistCm?: number;
  chestCm?: number;
  hipsCm?: number;
  bicepsCm?: number;
}

export interface TransformationPhoto {
  id: string;
  date: string; // YYYY-MM-DD
  weekNumber: number;
  weightKg: number;
  frontPhotoUrl?: string; // data URL or path
  sidePhotoUrl?: string;
  backPhotoUrl?: string;
  isMilestone: boolean;
  milestoneTitle?: string;
  notes?: string;
  measurements?: BodyMeasurements;
}

export interface WorkoutLog {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'gym' | 'yoga' | 'running' | 'walking' | 'hiit' | 'cricket' | 'cycling' | 'badminton' | 'other';
  durationMinutes: number;
  caloriesBurned: number;
  notes?: string;
}

export interface AppUser {
  uid: string;
  phoneNumber?: string | null;
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
}

