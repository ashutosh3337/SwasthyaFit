import test from 'node:test';
import assert from 'node:assert/strict';
import { searchFoodDatabase, MASTER_FOOD_DATABASE } from './foodDatabase';
import { FoodItem } from '../types';

test('database contains verified regional and standard Indian staples', () => {
  assert.ok(MASTER_FOOD_DATABASE.length > 80, 'Database should contain over 80 items');
  
  const bhakri = MASTER_FOOD_DATABASE.find(f => f.id === 'jowar_bhakri');
  assert.ok(bhakri, 'Jowar Bhakri should exist');
  assert.equal(bhakri?.category, 'breads');
  assert.equal(bhakri?.source, 'IFCT 2017');
});

test('searchFoodDatabase matches English queries', () => {
  const rotiResults = searchFoodDatabase('roti');
  assert.ok(rotiResults.length > 0, 'Searching for roti should return results');
  assert.ok(rotiResults.some(f => f.name.toLowerCase().includes('roti') || f.name.toLowerCase().includes('phulka')));
});

test('searchFoodDatabase matches Marathi aliases and regional staples', () => {
  const bhakriResults = searchFoodDatabase('bhakri');
  assert.ok(bhakriResults.length >= 2, 'Should find Jowar and Bajra bhakri');

  const pohaResults = searchFoodDatabase('pohe');
  assert.ok(pohaResults.length > 0, 'Searching for pohe should find Kanda Poha');

  const pithlaResults = searchFoodDatabase('pitla');
  assert.ok(pithlaResults.length > 0, 'Searching for pitla should find Pithla / Zunka');
});

test('searchFoodDatabase matches Devanagari script (Hindi/Marathi)', () => {
  const marathiResults = searchFoodDatabase('भाकरी');
  assert.ok(marathiResults.length >= 1, 'Searching for भाकरी should match Marathi name');

  const hindiResults = searchFoodDatabase('कांदा पोहा');
  assert.ok(hindiResults.length >= 1, 'Searching for कांदा पोहा should match Hindi name');
});

test('searchFoodDatabase filters by category correctly', () => {
  const breads = searchFoodDatabase('', 'breads');
  assert.ok(breads.length > 0, 'Should return bread items');
  assert.ok(breads.every(f => f.category === 'breads'), 'All items should belong to category breads');
});

test('searchFoodDatabase handles custom foods and favorites correctly', () => {
  const customItem: FoodItem = {
    id: 'custom_moms_dal',
    name: "Mom's Special Tadka Dal",
    category: 'dal',
    calories: 180,
    protein: 9,
    carbs: 22,
    fat: 6,
    fiber: 4,
    baseWeightG: 150,
    defaultUnit: 'katori',
    isVegetarian: true,
    isCustom: true,
    servingConversions: [
      { unit: 'katori', grams: 150, label: '1 Katori (150g)' },
      { unit: 'g', grams: 1, label: 'Grams (g)' },
    ],
  };

  const results = searchFoodDatabase('Tadka', 'all', [customItem], []);
  assert.ok(results.some(f => f.id === 'custom_moms_dal'), 'Should match custom food in search');

  const favoriteResults = searchFoodDatabase('', 'favorites', [customItem], ['custom_moms_dal']);
  assert.equal(favoriteResults.length, 1);
  assert.equal(favoriteResults[0].id, 'custom_moms_dal');
});

test('lookupBarcodeOpenFoodFacts returns verified Indian packaged presets', async () => {
  const { lookupBarcodeOpenFoodFacts } = await import('../utils/openFoodFacts');
  
  const amulMilk = await lookupBarcodeOpenFoodFacts('8901262010054');
  assert.ok(amulMilk, 'Should return Amul milk');
  assert.equal(amulMilk?.brand, 'Amul');
  assert.equal(amulMilk?.calories, 58);
  assert.equal(amulMilk?.defaultUnit, 'ml');

  const parleG = await lookupBarcodeOpenFoodFacts('8901719101037');
  assert.ok(parleG, 'Should return Parle-G');
  assert.equal(parleG?.calories, 454);
  assert.equal(parleG?.protein, 6.5);
});

test('searchFoodDatabase handles boiled vs raw legumes and multi-word queries', () => {
  const boiledChana = searchFoodDatabase('boiled chana');
  assert.ok(boiledChana.length > 0, 'Should find boiled chana entries');
  assert.ok(
    boiledChana.some((f) => f.id === 'kala_chana_boiled' || f.id === 'kabuli_chana_boiled'),
    'Should return Kala Chana or Kabuli Chana for boiled chana'
  );

  const boiledRajma = searchFoodDatabase('boiled rajma');
  assert.ok(boiledRajma.length > 0, 'Should find boiled rajma');
  assert.equal(boiledRajma[0].id, 'rajma_boiled');
  assert.equal(boiledRajma[0].status, 'cooked');

  const rawChana = searchFoodDatabase('raw chana');
  assert.ok(rawChana.length > 0, 'Should find raw chana');
  assert.equal(rawChana[0].status, 'raw');

  const southIndian = searchFoodDatabase('dosa');
  assert.ok(southIndian.length >= 2, 'Should find plain and masala dosa');

  const pasta = searchFoodDatabase('pasta');
  assert.ok(pasta.length > 0, 'Should find pasta');
});


