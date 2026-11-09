import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBMI,
  calculateBMR,
  calculateTDEE,
  calculateRecommendedTargets,
  getGramsForQuantity,
  convertUnits,
  calculateFoodNutrition,
  feetInchesToCm,
  cmToFeetInches,
  kgToLbs,
  lbsToKg,
} from './nutrition';
import { FoodItem } from '../types';

test('BMI calculation and Asian-Indian classifications', () => {
  // 70kg, 175cm -> BMI 22.9 (Healthy for Asian-Indian, cutoff is 22.9)
  const res1 = calculateBMI(70, 175);
  assert.equal(res1.bmi, 22.9);
  assert.equal(res1.status, 'normal');

  // 75kg, 175cm -> BMI 24.5 (Overweight in Asian Indian consensus)
  const res2 = calculateBMI(75, 175);
  assert.equal(res2.bmi, 24.5);
  assert.equal(res2.status, 'overweight');
  assert.equal(res2.asianCategory, 'Overweight (Asian Indian)');

  // 85kg, 175cm -> BMI 27.8 (Obese in Asian Indian consensus)
  const res3 = calculateBMI(85, 175);
  assert.equal(res3.bmi, 27.8);
  assert.equal(res3.status, 'obese');

  // Underweight test
  const res4 = calculateBMI(45, 170);
  assert.equal(res4.bmi, 15.6);
  assert.equal(res4.status, 'underweight');
});

test('BMR and TDEE calculations', () => {
  // Male 28 yrs, 72kg, 175cm
  // BMR = 10*72 + 6.25*175 - 5*28 + 5 = 720 + 1093.75 - 140 + 5 = 1678.75 -> 1679
  const bmrMale = calculateBMR('male', 72, 175, 28);
  assert.equal(bmrMale, 1679);

  // Moderately active (1.55 multiplier)
  const tdee = calculateTDEE(bmrMale, 'moderately_active');
  assert.equal(tdee, Math.round(1679 * 1.55));
});

test('Recommended targets with fat loss deficit', () => {
  const targets = calculateRecommendedTargets({
    gender: 'male',
    age: 26,
    weightKg: 75,
    heightCm: 175,
    activityLevel: 'moderately_active',
    goalType: 'lose',
    targetPaceKgPerWeek: 0.5,
  });

  assert.ok(targets.calorieTarget > 1500, 'Calorie target should be above safe floor');
  assert.ok(targets.calorieTarget < targets.tdee, 'Calorie target must have deficit');
  assert.ok(targets.proteinTargetG >= 100, 'Protein target must be sufficient');
  assert.ok(targets.waterTargetMl >= 2500, 'Water target must be at least 2.5L');
});

test('Food unit conversions and nutritional calculation', () => {
  const mockRoti: FoodItem = {
    id: 'roti_phulka',
    name: 'Phulka Roti',
    category: 'breads',
    isVegetarian: true,
    baseWeightG: 35, // 1 roti ~ 35g
    defaultUnit: 'piece',
    calories: 85,
    protein: 3.0,
    carbs: 17.0,
    fat: 0.5,
    fiber: 2.2,
    servingConversions: [
      { unit: 'piece', grams: 35, label: '1 Roti (35g)' },
      { unit: 'roti', grams: 35, label: '1 Roti (35g)' },
      { unit: 'g', grams: 1, label: 'Grams (g)' },
    ],
  };

  // 2 rotis should be 70g, 170 calories, 6g protein
  const nutri2Rotis = calculateFoodNutrition(mockRoti, 2, 'piece');
  assert.equal(nutri2Rotis.grams, 70);
  assert.equal(nutri2Rotis.calories, 170);
  assert.equal(nutri2Rotis.protein, 6.0);
  assert.equal(nutri2Rotis.carbs, 34.0);

  // 105 grams of roti should convert to 3 pieces
  const pieces = convertUnits(mockRoti, 105, 'g', 'piece');
  assert.equal(pieces, 3);
});

test('Height and weight converters', () => {
  // 5 ft 10 in is ~178 cm
  const cm = feetInchesToCm(5, 10);
  assert.equal(cm, 178);

  const { feet, inches } = cmToFeetInches(178);
  assert.equal(feet, 5);
  assert.equal(inches, 10);

  // 70 kg in lbs
  const lbs = kgToLbs(70);
  assert.equal(lbs, 154.3);
  assert.equal(lbsToKg(154.3), 70);
});
