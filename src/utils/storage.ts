import { AppUser, DayLog, FoodItem, LoggedMealItem, TransformationPhoto, UserProfile, WeightEntry, WorkoutLog } from '../types';
import { formatDateKey } from './nutrition';

const STORAGE_KEYS = {
  PROFILE: 'swasthya_profile_v1',
  DAY_LOGS: 'swasthya_day_logs_v1',
  WEIGHT_ENTRIES: 'swasthya_weight_history_v1',
  PROGRESS_PHOTOS: 'swasthya_progress_photos_v1',
  CUSTOM_FOODS: 'swasthya_custom_foods_v1',
  WORKOUT_LOGS: 'swasthya_workout_logs_v1',
  FAVORITES: 'swasthya_favorites_v1',
};

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Arjun Sharma',
  age: 28,
  gender: 'male',
  heightCm: 175,
  heightUnit: 'cm',
  heightFt: 5,
  heightIn: 9,
  weightKg: 75.8,
  weightUnit: 'kg',
  goalWeightKg: 70.0,
  activityLevel: 'moderately_active',
  goalType: 'lose',
  targetPaceKgPerWeek: 0.5,
  calorieTarget: 1950,
  proteinTargetG: 135,
  carbsTargetG: 215,
  fatTargetG: 55,
  fiberTargetG: 32,
  waterTargetMl: 3000,
  stepTarget: 9000,
  dietaryPreference: 'vegetarian',
  isOnboarded: true,
  theme: 'dark',
  favorites: ['roti_phulka', 'dal_toor_tadka', 'palak_paneer', 'idli_steamed', 'whey_protein_scoop'],
};

// SVG data URI for demo transformation avatars (clean, stylized fitness silhouettes)
const SVG_SAMPLE_PHOTO_START = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500" fill="%230f172a"><rect width="400" height="500" fill="%231e293b"/><circle cx="200" cy="110" r="50" fill="%23f97316" opacity="0.8"/><path d="M140 210 Q 200 170 260 210 Q 280 340 250 460 L 150 460 Q 120 340 140 210 Z" fill="%23334155"/><circle cx="200" cy="270" r="28" fill="%23f97316" opacity="0.3"/><text x="200" y="475" fill="%2394a3b8" font-size="14" text-anchor="middle" font-family="sans-serif">Day 1 Baseline (79.5 kg)</text></svg>`;

const SVG_SAMPLE_PHOTO_MID = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500" fill="%230f172a"><rect width="400" height="500" fill="%231e293b"/><circle cx="200" cy="110" r="48" fill="%2310b981" opacity="0.8"/><path d="M145 200 Q 200 165 255 200 Q 270 330 245 460 L 155 460 Q 130 330 145 200 Z" fill="%230f766e"/><circle cx="200" cy="260" r="24" fill="%2310b981" opacity="0.4"/><text x="200" y="475" fill="%2394a3b8" font-size="14" text-anchor="middle" font-family="sans-serif">Week 6 Progress (76.8 kg)</text></svg>`;

const SVG_SAMPLE_PHOTO_CURRENT = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500" fill="%230f172a"><rect width="400" height="500" fill="%231e293b"/><circle cx="200" cy="110" r="46" fill="%2338bdf8" opacity="0.9"/><path d="M150 190 Q 200 160 250 190 Q 260 320 240 460 L 160 460 Q 140 320 150 190 Z" fill="%230369a1"/><circle cx="200" cy="250" r="20" fill="%2338bdf8" opacity="0.5"/><text x="200" y="475" fill="%2338bdf8" font-size="14" text-anchor="middle" font-family="sans-serif">Week 12 Lean Definition (75.8 kg)</text></svg>`;

export function getProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (!raw) {
      saveProfile(DEFAULT_PROFILE);
      return DEFAULT_PROFILE;
    }
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
  } catch (err) {
    console.warn('Failed to save profile', err);
  }
}

export function getDayLogs(): Record<string, DayLog> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DAY_LOGS);
    if (!raw) {
      const seedLogs = generateSeedDayLogs();
      saveDayLogs(seedLogs);
      return seedLogs;
    }
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function saveDayLogs(logs: Record<string, DayLog>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DAY_LOGS, JSON.stringify(logs));
  } catch (err) {
    console.warn('Failed to save day logs', err);
  }
}

export function getDayLog(date: string): DayLog {
  const all = getDayLogs();
  if (all[date]) return all[date];
  return {
    date,
    meals: [],
    waterMl: 0,
    steps: 0,
  };
}

export function updateDayLog(date: string, partial: Partial<DayLog>): DayLog {
  const all = getDayLogs();
  const current = all[date] || { date, meals: [], waterMl: 0, steps: 0 };
  const updated: DayLog = { ...current, ...partial };
  all[date] = updated;
  saveDayLogs(all);
  return updated;
}

export function addMealToDay(date: string, item: LoggedMealItem): DayLog {
  const current = getDayLog(date);
  const updatedMeals = [...current.meals, item];
  return updateDayLog(date, { meals: updatedMeals });
}

export function removeMealFromDay(date: string, itemId: string): DayLog {
  const current = getDayLog(date);
  const updatedMeals = current.meals.filter((m) => m.id !== itemId);
  return updateDayLog(date, { meals: updatedMeals });
}

export function copyPreviousDayMeals(targetDate: string, sourceDate: string): DayLog {
  const source = getDayLog(sourceDate);
  const target = getDayLog(targetDate);
  const clonedItems: LoggedMealItem[] = source.meals.map((m) => ({
    ...m,
    id: `cloned_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  }));
  return updateDayLog(targetDate, { meals: [...target.meals, ...clonedItems] });
}

export function getWeightHistory(): WeightEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WEIGHT_ENTRIES);
    if (!raw) {
      const seedWeights = generateSeedWeightHistory();
      saveWeightHistory(seedWeights);
      return seedWeights;
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveWeightHistory(entries: WeightEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.WEIGHT_ENTRIES, JSON.stringify(entries));
  } catch (err) {
    console.warn('Failed to save weight history', err);
  }
}

export function addWeightEntry(weightKg: number, dateStr?: string, notes?: string): WeightEntry[] {
  const history = getWeightHistory();
  const date = dateStr || formatDateKey();
  const newEntry: WeightEntry = {
    id: `wt_${Date.now()}`,
    date,
    weightKg: Math.round(weightKg * 10) / 10,
    notes,
  };
  // Replace if exists on same date, else append
  const filtered = history.filter((e) => e.date !== date);
  filtered.push(newEntry);
  filtered.sort((a, b) => a.date.localeCompare(b.date));
  saveWeightHistory(filtered);

  // Also update user profile current weight
  const profile = getProfile();
  profile.weightKg = weightKg;
  saveProfile(profile);

  return filtered;
}

export function deleteWeightEntry(id: string): WeightEntry[] {
  const history = getWeightHistory();
  const filtered = history.filter((e) => e.id !== id);
  saveWeightHistory(filtered);
  return filtered;
}

export function getProgressPhotos(): TransformationPhoto[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROGRESS_PHOTOS);
    if (!raw) {
      const seedPhotos = generateSeedProgressPhotos();
      saveProgressPhotos(seedPhotos);
      return seedPhotos;
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveProgressPhotos(photos: TransformationPhoto[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PROGRESS_PHOTOS, JSON.stringify(photos));
  } catch (err) {
    console.warn('Failed to save progress photos', err);
  }
}

export function addProgressPhoto(photo: Omit<TransformationPhoto, 'id'>): TransformationPhoto[] {
  const photos = getProgressPhotos();
  const newPhoto: TransformationPhoto = {
    ...photo,
    id: `photo_${Date.now()}`,
  };
  const updated = [...photos, newPhoto].sort((a, b) => a.date.localeCompare(b.date));
  saveProgressPhotos(updated);
  return updated;
}

export function deleteProgressPhoto(id: string): TransformationPhoto[] {
  const photos = getProgressPhotos();
  const updated = photos.filter((p) => p.id !== id);
  saveProgressPhotos(updated);
  return updated;
}

export function getCustomFoods(): FoodItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_FOODS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomFood(food: FoodItem): FoodItem[] {
  const current = getCustomFoods();
  const updated = [food, ...current.filter((f) => f.id !== food.id)];
  try {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_FOODS, JSON.stringify(updated));
  } catch (err) {
    console.warn('Failed to save custom food', err);
  }
  return updated;
}

export function deleteCustomFood(id: string): FoodItem[] {
  const current = getCustomFoods();
  const updated = current.filter((f) => f.id !== id);
  try {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_FOODS, JSON.stringify(updated));
  } catch (err) {
    console.warn('Failed to delete custom food', err);
  }
  return updated;
}

export function getWorkoutLogs(): WorkoutLog[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WORKOUT_LOGS);
    if (!raw) {
      const seed = generateSeedWorkouts();
      saveWorkoutLogs(seed);
      return seed;
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveWorkoutLogs(logs: WorkoutLog[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.WORKOUT_LOGS, JSON.stringify(logs));
  } catch (err) {
    console.warn('Failed to save workouts', err);
  }
}

export function addWorkoutLog(workout: Omit<WorkoutLog, 'id'>): WorkoutLog[] {
  const current = getWorkoutLogs();
  const newLog: WorkoutLog = {
    ...workout,
    id: `wo_${Date.now()}`,
  };
  const updated = [newLog, ...current];
  saveWorkoutLogs(updated);
  return updated;
}

export function calculateStreak(dayLogs: Record<string, DayLog>): number {
  let streak = 0;
  const today = new Date();

  // Check today first, or yesterday if today not logged yet
  for (let i = 0; i < 365; i++) {
    const checkDate = new Date();
    checkDate.setDate(today.getDate() - i);
    const key = formatDateKey(checkDate);
    const log = dayLogs[key];

    if (log && log.meals && log.meals.length > 0) {
      streak++;
    } else {
      // If today is empty, don't break streak yet, check yesterday
      if (i === 0) continue;
      break;
    }
  }

  return Math.max(streak, 1);
}

// ----------------- USER SESSION -----------------

export function getStoredUserSession(): AppUser | null {
  try {
    const raw = localStorage.getItem('swasthyafit_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveStoredUserSession(user: AppUser): void {
  try {
    localStorage.setItem('swasthyafit_session', JSON.stringify(user));
  } catch (err) {
    console.warn('Failed to save session', err);
  }
}

export function clearStoredUserSession(): void {
  try {
    localStorage.removeItem('swasthyafit_session');
  } catch (err) {
    console.warn('Failed to clear session', err);
  }
}

// ----------------- SEED GENERATORS -----------------

function generateSeedDayLogs(): Record<string, DayLog> {
  const todayKey = formatDateKey();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = formatDateKey(yesterday);

  return {
    [todayKey]: {
      date: todayKey,
      waterMl: 2250,
      steps: 7420,
      notes: 'Feeling light and energetic today!',
      meals: [
        {
          id: 'meal_1',
          foodId: 'idli_steamed',
          name: 'Steamed Idli',
          hindiName: 'इडली',
          mealType: 'breakfast',
          quantity: 2,
          unit: 'piece',
          grams: 90,
          calories: 120,
          protein: 4.2,
          carbs: 25.6,
          fat: 0.4,
          fiber: 1.6,
          timestamp: '08:30 AM',
        },
        {
          id: 'meal_2',
          foodId: 'sambar',
          name: 'South Indian Sambar',
          hindiName: 'सांभर',
          mealType: 'breakfast',
          quantity: 1,
          unit: 'katori',
          grams: 150,
          calories: 112,
          protein: 4.8,
          carbs: 17.2,
          fat: 2.7,
          fiber: 4.2,
          timestamp: '08:35 AM',
        },
        {
          id: 'meal_3',
          foodId: 'chai_no_sugar',
          name: 'Masala Chai (No Sugar)',
          hindiName: 'बिना चीनी की चाय',
          mealType: 'breakfast',
          quantity: 1,
          unit: 'cup',
          grams: 150,
          calories: 60,
          protein: 2.8,
          carbs: 4.8,
          fat: 3.5,
          fiber: 0,
          timestamp: '08:45 AM',
        },
        {
          id: 'meal_4',
          foodId: 'roti_phulka',
          name: 'Phulka / Roti (No Ghee)',
          hindiName: 'रोटी / फुल्का',
          mealType: 'lunch',
          quantity: 2,
          unit: 'roti',
          grams: 70,
          calories: 170,
          protein: 6.2,
          carbs: 35.0,
          fat: 1.0,
          fiber: 4.6,
          timestamp: '01:15 PM',
        },
        {
          id: 'meal_5',
          foodId: 'palak_paneer',
          name: 'Palak Paneer',
          hindiName: 'पालक पनीर',
          mealType: 'lunch',
          quantity: 1,
          unit: 'katori',
          grams: 150,
          calories: 225,
          protein: 11.7,
          carbs: 9.3,
          fat: 16.5,
          fiber: 4.8,
          timestamp: '01:20 PM',
        },
        {
          id: 'meal_6',
          foodId: 'dal_toor_tadka',
          name: 'Yellow Toor Dal Tadka',
          hindiName: 'तूर / अरहर दाल तड़का',
          mealType: 'lunch',
          quantity: 1,
          unit: 'katori',
          grams: 150,
          calories: 147,
          protein: 7.8,
          carbs: 20.2,
          fat: 4.2,
          fiber: 5.2,
          timestamp: '01:25 PM',
        },
        {
          id: 'meal_7',
          foodId: 'dahi_curd',
          name: 'Plain Homemade Curd',
          hindiName: 'दही',
          mealType: 'lunch',
          quantity: 1,
          unit: 'katori',
          grams: 150,
          calories: 98,
          protein: 5.2,
          carbs: 6.8,
          fat: 5.4,
          fiber: 0,
          timestamp: '01:30 PM',
        },
        {
          id: 'meal_8',
          foodId: 'makhana_roasted',
          name: 'Roasted Makhana',
          hindiName: 'भुना हुआ मखाना',
          mealType: 'snack',
          quantity: 1,
          unit: 'bowl',
          grams: 30,
          calories: 135,
          protein: 3.2,
          carbs: 21.0,
          fat: 4.2,
          fiber: 2.8,
          timestamp: '05:15 PM',
        },
        {
          id: 'meal_9',
          foodId: 'whey_protein_scoop',
          name: 'Whey Protein Isolate',
          hindiName: 'व्हे प्रोटीन',
          mealType: 'snack',
          quantity: 1,
          unit: 'scoop',
          grams: 32,
          calories: 125,
          protein: 24.5,
          carbs: 2.2,
          fat: 1.5,
          fiber: 0.5,
          timestamp: '06:30 PM',
        },
      ],
    },
    [yesterdayKey]: {
      date: yesterdayKey,
      waterMl: 3000,
      steps: 9200,
      notes: 'Completed full back and bicep workout',
      meals: [
        {
          id: 'y_meal_1',
          foodId: 'poha',
          name: 'Kanda Poha',
          hindiName: 'कांदा पोहा',
          mealType: 'breakfast',
          quantity: 1,
          unit: 'plate',
          grams: 200,
          calories: 320,
          protein: 6.8,
          carbs: 54.0,
          fat: 9.0,
          fiber: 4.2,
          timestamp: '08:45 AM',
        },
        {
          id: 'y_meal_2',
          foodId: 'dal_khichdi',
          name: 'Moong Dal Khichdi',
          hindiName: 'मूंग दाल खिचड़ी',
          mealType: 'lunch',
          quantity: 1,
          unit: 'bowl',
          grams: 250,
          calories: 300,
          protein: 10.5,
          carbs: 53.8,
          fat: 5.5,
          fiber: 6.2,
          timestamp: '01:30 PM',
        },
        {
          id: 'y_meal_3',
          foodId: 'roti_phulka',
          name: 'Phulka / Roti',
          hindiName: 'रोटी',
          mealType: 'dinner',
          quantity: 3,
          unit: 'roti',
          grams: 105,
          calories: 255,
          protein: 9.3,
          carbs: 52.5,
          fat: 1.5,
          fiber: 6.9,
          timestamp: '08:15 PM',
        },
        {
          id: 'y_meal_4',
          foodId: 'rajma_curry',
          name: 'Punjabi Rajma Masala',
          hindiName: 'पंजाबी राजमा',
          mealType: 'dinner',
          quantity: 1,
          unit: 'bowl',
          grams: 250,
          calories: 312,
          protein: 17.0,
          carbs: 45.0,
          fat: 8.8,
          fiber: 13.0,
          timestamp: '08:20 PM',
        },
      ],
    },
  };
}

function generateSeedWeightHistory(): WeightEntry[] {
  const entries: WeightEntry[] = [];
  const baseWeight = 79.8;
  const daysAgo = 60;

  for (let i = daysAgo; i >= 0; i -= 5) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const progressFactor = (daysAgo - i) / daysAgo;
    // Gradual loss from 79.8 down to 75.8 with slight natural fluctuations
    const weight = baseWeight - progressFactor * 4.0 + (Math.sin(i) * 0.2);
    entries.push({
      id: `seed_wt_${i}`,
      date: formatDateKey(d),
      weightKg: Math.round(weight * 10) / 10,
      notes: i === daysAgo ? 'Day 1 starting weight' : undefined,
    });
  }

  return entries;
}

function generateSeedProgressPhotos(): TransformationPhoto[] {
  const d1 = new Date();
  d1.setDate(d1.getDate() - 70);

  const d2 = new Date();
  d2.setDate(d2.getDate() - 35);

  const d3 = new Date();

  return [
    {
      id: 'photo_1',
      date: formatDateKey(d1),
      weekNumber: 1,
      weightKg: 79.5,
      frontPhotoUrl: SVG_SAMPLE_PHOTO_START,
      isMilestone: true,
      milestoneTitle: 'Baseline Day 1',
      notes: 'Day 1 of the journey! Committed to 10k steps, tracking every katori of dal & sabzi.',
      measurements: { waistCm: 92, chestCm: 102, hipsCm: 104, bicepsCm: 34 },
    },
    {
      id: 'photo_2',
      date: formatDateKey(d2),
      weekNumber: 6,
      weightKg: 77.2,
      frontPhotoUrl: SVG_SAMPLE_PHOTO_MID,
      isMilestone: true,
      milestoneTitle: '-2.3kg Milestone',
      notes: 'Midway check-in! Waist measurement down by 4 cm. Jeans feeling noticeably looser.',
      measurements: { waistCm: 88, chestCm: 101, hipsCm: 101, bicepsCm: 34.5 },
    },
    {
      id: 'photo_3',
      date: formatDateKey(d3),
      weekNumber: 12,
      weightKg: 75.8,
      frontPhotoUrl: SVG_SAMPLE_PHOTO_CURRENT,
      isMilestone: true,
      milestoneTitle: '12-Week Transformation',
      notes: 'Down 3.7 kg! Visible abdominal definition and endurance doubled on evening runs.',
      measurements: { waistCm: 84, chestCm: 103, hipsCm: 98, bicepsCm: 35.5 },
    },
  ];
}

function generateSeedWorkouts(): WorkoutLog[] {
  const todayKey = formatDateKey();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = formatDateKey(yesterday);

  return [
    {
      id: 'wo_1',
      date: todayKey,
      type: 'gym',
      durationMinutes: 45,
      caloriesBurned: 320,
      notes: 'Upper body push day (Chest, Shoulders, Triceps)',
    },
    {
      id: 'wo_2',
      date: yesterdayKey,
      type: 'walking',
      durationMinutes: 40,
      caloriesBurned: 180,
      notes: 'Evening brisk walk in neighborhood park',
    },
  ];
}

// Export data as JSON file
export function exportDataAsJSON(): void {
  const backup = {
    exportDate: new Date().toISOString(),
    profile: getProfile(),
    dayLogs: getDayLogs(),
    weightHistory: getWeightHistory(),
    progressPhotos: getProgressPhotos(),
    customFoods: getCustomFoods(),
    workouts: getWorkoutLogs(),
  };

  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backup, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `swasthyafit_backup_${formatDateKey()}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

// Export meals as CSV
export function exportMealsAsCSV(): void {
  const logs = getDayLogs();
  const rows: string[] = ['Date,Meal,Food Name,Quantity,Unit,Grams,Calories,Protein(g),Carbs(g),Fat(g),Fiber(g),Time'];

  Object.values(logs).forEach((day) => {
    day.meals.forEach((m) => {
      rows.push(
        `"${day.date}","${m.mealType}","${m.name.replace(/"/g, '""')}","${m.quantity}","${m.unit}","${m.grams}","${m.calories}","${m.protein}","${m.carbs}","${m.fat}","${m.fiber}","${m.timestamp}"`
      );
    });
  });

  const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent(rows.join('\n'));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', csvContent);
  downloadAnchor.setAttribute('download', `swasthyafit_meals_${formatDateKey()}.csv`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

// Restore data from JSON
export function importDataFromJSON(jsonString: string): boolean {
  try {
    const data = JSON.parse(jsonString);
    if (data.profile) saveProfile(data.profile);
    if (data.dayLogs) saveDayLogs(data.dayLogs);
    if (data.weightHistory) saveWeightHistory(data.weightHistory);
    if (data.progressPhotos) saveProgressPhotos(data.progressPhotos);
    if (data.customFoods) {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_FOODS, JSON.stringify(data.customFoods));
    }
    if (data.workouts) saveWorkoutLogs(data.workouts);
    return true;
  } catch (err) {
    console.error('Import failed', err);
    return false;
  }
}

// Reset all demo data
export function resetToDemoData(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.PROFILE);
    localStorage.removeItem(STORAGE_KEYS.DAY_LOGS);
    localStorage.removeItem(STORAGE_KEYS.WEIGHT_ENTRIES);
    localStorage.removeItem(STORAGE_KEYS.PROGRESS_PHOTOS);
    localStorage.removeItem(STORAGE_KEYS.CUSTOM_FOODS);
    localStorage.removeItem(STORAGE_KEYS.WORKOUT_LOGS);
  } catch (err) {
    console.warn('Could not clear some localStorage keys:', err);
  }
  saveProfile(DEFAULT_PROFILE);
  saveDayLogs(generateSeedDayLogs());
  saveWeightHistory(generateSeedWeightHistory());
  saveProgressPhotos(generateSeedProgressPhotos());
  saveWorkoutLogs(generateSeedWorkouts());
}
