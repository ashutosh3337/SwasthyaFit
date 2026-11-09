import { FoodItem } from '../types';

export interface OpenFoodFactsProduct {
  barcode: string;
  name: string;
  brand?: string;
  servingSize?: string;
  servingGrams?: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  imageUrl?: string;
}

const INDIAN_BARCODE_PRESETS: Record<string, Partial<FoodItem>> = {
  '8901262010054': {
    name: 'Amul Taaza Toned Milk',
    brand: 'Amul',
    category: 'dairy',
    isVegetarian: true,
    isVegan: false,
    baseWeightG: 100,
    defaultUnit: 'ml',
    calories: 58,
    protein: 3.1,
    carbs: 4.8,
    fat: 3.0,
    fiber: 0,
    servingConversions: [
      { unit: 'glass', grams: 200, label: '1 Glass (200ml)' },
      { unit: 'cup', grams: 150, label: '1 Small Cup (150ml)' },
      { unit: 'ml', grams: 1, label: 'ml' },
    ],
  },
  '8901719101037': {
    name: 'Parle-G Gluco Biscuits',
    brand: 'Parle',
    category: 'snacks',
    isVegetarian: true,
    isVegan: true,
    baseWeightG: 100,
    defaultUnit: 'piece',
    calories: 454,
    protein: 6.5,
    carbs: 78.2,
    fat: 13.0,
    fiber: 1.5,
    servingConversions: [
      { unit: 'piece', grams: 5, label: '1 Biscuit (5g)' },
      { unit: 'g', grams: 1, label: 'Grams (g)' },
    ],
  },
  '8901491101838': {
    name: 'Quaker Whole Grain Rolled Oats',
    brand: 'Quaker',
    category: 'breakfast',
    isVegetarian: true,
    isVegan: true,
    baseWeightG: 100,
    defaultUnit: 'g',
    calories: 389,
    protein: 12.6,
    carbs: 66.8,
    fat: 7.2,
    fiber: 10.6,
    servingConversions: [
      { unit: 'bowl', grams: 40, label: '1 Serving Bowl (40g dry)' },
      { unit: 'tbsp', grams: 10, label: '1 Tbsp (10g)' },
      { unit: 'g', grams: 1, label: 'Grams (g)' },
    ],
  },
  '8901058852332': {
    name: 'Tata Salt Vacuum Evaporated Iodised',
    brand: 'Tata',
    category: 'sabzi',
    isVegetarian: true,
    isVegan: true,
    baseWeightG: 100,
    defaultUnit: 'tsp',
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
    servingConversions: [
      { unit: 'tsp', grams: 5, label: '1 Tsp (5g)' },
      { unit: 'g', grams: 1, label: 'Grams (g)' },
    ],
  },
  '8901030383793': {
    name: 'Maggi 2-Minute Masala Noodles',
    brand: 'Nestle Maggi',
    category: 'snacks',
    isVegetarian: true,
    isVegan: false,
    baseWeightG: 70,
    defaultUnit: 'piece',
    calories: 310,
    protein: 6.8,
    carbs: 43.5,
    fat: 12.1,
    fiber: 2.8,
    servingConversions: [
      { unit: 'piece', grams: 70, label: '1 Single Pack (70g)' },
      { unit: 'bowl', grams: 180, label: '1 Cooked Bowl (180g)' },
      { unit: 'g', grams: 1, label: 'Grams (g)' },
    ],
  },
  '8904004400282': {
    name: "Haldiram's Nagpur Aloo Bhujia",
    brand: "Haldiram's",
    category: 'snacks',
    isVegetarian: true,
    isVegan: true,
    baseWeightG: 100,
    defaultUnit: 'tbsp',
    calories: 588,
    protein: 8.5,
    carbs: 44.0,
    fat: 42.0,
    fiber: 3.5,
    servingConversions: [
      { unit: 'tbsp', grams: 15, label: '1 Heaped Tbsp (15g)' },
      { unit: 'bowl', grams: 35, label: 'Small Snack Bowl (35g)' },
      { unit: 'g', grams: 1, label: 'Grams (g)' },
    ],
  },
  '8906073400018': {
    name: 'Epigamia Natural Greek Yogurt',
    brand: 'Epigamia',
    category: 'dairy',
    isVegetarian: true,
    isVegan: false,
    baseWeightG: 90,
    defaultUnit: 'cup',
    calories: 78,
    protein: 6.5,
    carbs: 4.8,
    fat: 3.8,
    fiber: 0,
    servingConversions: [
      { unit: 'cup', grams: 90, label: '1 Cup (90g)' },
      { unit: 'tbsp', grams: 25, label: '1 Tbsp (25g)' },
      { unit: 'g', grams: 1, label: 'Grams (g)' },
    ],
  },
};

/**
 * Fetches product nutrition from Open Food Facts using barcode
 */
export async function lookupBarcodeOpenFoodFacts(
  barcode: string
): Promise<FoodItem | null> {
  const cleanCode = barcode.trim().replace(/[^0-9]/g, '');
  if (!cleanCode) return null;

  // Check verified popular presets first
  if (INDIAN_BARCODE_PRESETS[cleanCode]) {
    const preset = INDIAN_BARCODE_PRESETS[cleanCode];
    return {
      id: `off_${cleanCode}`,
      name: preset.name || `Packaged Item (${cleanCode})`,
      category: preset.category || 'snacks',
      isVegetarian: preset.isVegetarian ?? true,
      isVegan: preset.isVegan ?? false,
      baseWeightG: preset.baseWeightG || 100,
      defaultUnit: preset.defaultUnit || 'g',
      calories: preset.calories || 0,
      protein: preset.protein || 0,
      carbs: preset.carbs || 0,
      fat: preset.fat || 0,
      fiber: preset.fiber || 0,
      source: 'Open Food Facts (Verified)',
      status: 'packaged',
      brand: preset.brand,
      barcode: cleanCode,
      accuracy: 'packaged',
      servingConversions: preset.servingConversions || [
        { unit: 'g', grams: 1, label: 'Grams (g)' },
      ],
    };
  }

  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${cleanCode}.json`
    );
    if (!res.ok) return null;

    const data = await res.json();
    if (data.status !== 1 || !data.product) return null;

    const p = data.product;
    const nutriments = p.nutriments || {};

    const name =
      p.product_name_en ||
      p.product_name ||
      p.generic_name ||
      `Packaged Item (${cleanCode})`;

    const brand = p.brands || p.brand_owner || undefined;

    // Nutritional metrics normalized per 100g/ml
    const calories =
      Math.round(
        nutriments['energy-kcal_100g'] ??
        nutriments['energy-kcal'] ??
        (nutriments['energy_100g'] ? nutriments['energy_100g'] / 4.184 : 0)
      ) || 0;

    const protein =
      Math.round(
        (Number(nutriments['proteins_100g'] ?? nutriments['proteins'] ?? 0)) * 10
      ) / 10;

    const carbs =
      Math.round(
        (Number(nutriments['carbohydrates_100g'] ?? nutriments['carbohydrates'] ?? 0)) * 10
      ) / 10;

    const fat =
      Math.round(
        (Number(nutriments['fat_100g'] ?? nutriments['fat'] ?? 0)) * 10
      ) / 10;

    const fiber =
      Math.round(
        (Number(nutriments['fiber_100g'] ?? nutriments['fiber'] ?? 0)) * 10
      ) / 10;

    // Serving size deduction
    let servingGrams = 100;
    if (p.serving_quantity) {
      servingGrams = Math.round(Number(p.serving_quantity)) || 100;
    } else if (p.serving_size) {
      const match = p.serving_size.match(/(\d+(?:\.\d+)?)\s*(?:g|ml)/i);
      if (match) {
        servingGrams = Math.round(parseFloat(match[1])) || 100;
      }
    }

    const isLiquid = (p.quantity && p.quantity.includes('ml')) || p.serving_size?.includes('ml');

    const foodItem: FoodItem = {
      id: `off_${cleanCode}`,
      name: brand ? `${brand} ${name}` : name,
      category: 'snacks',
      isVegetarian: !(p.ingredients_analysis_tags || []).includes('en:non-vegetarian'),
      isVegan: (p.ingredients_analysis_tags || []).includes('en:vegan'),
      baseWeightG: 100,
      defaultUnit: isLiquid ? 'ml' : 'g',
      calories,
      protein,
      carbs,
      fat,
      fiber,
      source: 'Open Food Facts',
      status: 'packaged',
      brand,
      barcode: cleanCode,
      accuracy: 'packaged',
      servingConversions: [
        {
          unit: 'piece',
          grams: servingGrams,
          label: `1 Serving (${servingGrams}${isLiquid ? 'ml' : 'g'})`,
        },
        { unit: isLiquid ? 'ml' : 'g', grams: 1, label: isLiquid ? 'ml' : 'Grams (g)' },
      ],
    };

    return foodItem;
  } catch (err) {
    console.warn('Open Food Facts barcode lookup error:', err);
    return null;
  }
}

/**
 * Searches Open Food Facts by text query for packaged products
 */
export async function searchOpenFoodFactsProducts(query: string): Promise<FoodItem[]> {
  const clean = query.trim();
  if (!clean || clean.length < 2) return [];

  try {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
      clean
    )}&search_simple=1&action=process&json=1&page_size=10`;
    const res = await fetch(url);
    if (!res.ok) return [];

    const data = await res.json();
    if (!data.products || !Array.isArray(data.products)) return [];

    const items: FoodItem[] = [];

    for (const p of data.products) {
      if (!p.product_name && !p.product_name_en) continue;

      const nutriments = p.nutriments || {};
      const cleanCode = p.code || p._id || `off_${Math.random().toString(36).substring(2, 8)}`;
      const name = p.product_name_en || p.product_name;
      const brand = p.brands || p.brand_owner || undefined;

      const calories =
        Math.round(
          nutriments['energy-kcal_100g'] ??
          nutriments['energy-kcal'] ??
          (nutriments['energy_100g'] ? nutriments['energy_100g'] / 4.184 : 0)
        ) || 0;

      const protein =
        Math.round((Number(nutriments['proteins_100g'] ?? nutriments['proteins'] ?? 0)) * 10) / 10;
      const carbs =
        Math.round(
          (Number(nutriments['carbohydrates_100g'] ?? nutriments['carbohydrates'] ?? 0)) * 10
        ) / 10;
      const fat =
        Math.round((Number(nutriments['fat_100g'] ?? nutriments['fat'] ?? 0)) * 10) / 10;
      const fiber =
        Math.round((Number(nutriments['fiber_100g'] ?? nutriments['fiber'] ?? 0)) * 10) / 10;

      let servingGrams = 100;
      if (p.serving_quantity) {
        servingGrams = Math.round(Number(p.serving_quantity)) || 100;
      }

      const isLiquid = (p.quantity && p.quantity.includes('ml')) || p.serving_size?.includes('ml');

      items.push({
        id: `off_${cleanCode}`,
        name: brand ? `${brand} ${name}` : name,
        category: 'snacks',
        isVegetarian: !(p.ingredients_analysis_tags || []).includes('en:non-vegetarian'),
        isVegan: (p.ingredients_analysis_tags || []).includes('en:vegan'),
        baseWeightG: 100,
        defaultUnit: isLiquid ? 'ml' : 'g',
        calories,
        protein,
        carbs,
        fat,
        fiber,
        source: 'Open Food Facts',
        status: 'packaged',
        brand,
        barcode: cleanCode,
        accuracy: 'packaged',
        servingConversions: [
          {
            unit: 'piece',
            grams: servingGrams,
            label: `1 Serving (${servingGrams}${isLiquid ? 'ml' : 'g'})`,
          },
          { unit: isLiquid ? 'ml' : 'g', grams: 1, label: isLiquid ? 'ml' : 'Grams (g)' },
        ],
      });
    }

    return items;
  } catch (err) {
    console.warn('Open Food Facts text search error:', err);
    return [];
  }
}

