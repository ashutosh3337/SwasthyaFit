import {
  loadDayLogsCloud,
  loadProgressPhotosCloud,
  loadUserProfileCloud,
  loadWeightHistoryCloud,
  loadWorkoutLogsCloud,
  saveDayLogCloud,
  saveProgressPhotoCloud,
  saveUserProfileCloud,
  saveWeightEntryCloud,
  saveWorkoutLogCloud,
} from '../firebase/firestoreService';
import { uploadProgressPhotoToStorage } from '../firebase/storageService';
import { DayLog, TransformationPhoto, UserProfile, WeightEntry, WorkoutLog } from '../types';

const STORAGE_KEYS = {
  PROFILE: 'swasthya_profile_v1',
  DAY_LOGS: 'swasthya_day_logs_v1',
  WEIGHT_ENTRIES: 'swasthya_weight_history_v1',
  PROGRESS_PHOTOS: 'swasthya_progress_photos_v1',
  CUSTOM_FOODS: 'swasthya_custom_foods_v1',
  WORKOUT_LOGS: 'swasthya_workout_logs_v1',
  MIGRATION_FLAG: 'swasthya_guest_migrated_',
};

export interface MigrationSummary {
  dayLogsCount: number;
  weightEntriesCount: number;
  photosCount: number;
  workoutsCount: number;
  success: boolean;
  error?: string;
}

/**
 * Safely migrates local guest data to the authenticated user's Firestore cloud account.
 * Preserves all existing cloud records and merges guest items without creating duplicates.
 * Only marks migration complete when cloud write succeeds.
 */
export async function migrateGuestDataToCloud(uid: string): Promise<MigrationSummary> {
  const summary: MigrationSummary = {
    dayLogsCount: 0,
    weightEntriesCount: 0,
    photosCount: 0,
    workoutsCount: 0,
    success: false,
  };

  if (!uid) return summary;

  // Check if we already migrated this guest session to this UID
  const flagKey = `${STORAGE_KEYS.MIGRATION_FLAG}${uid}`;
  if (localStorage.getItem(flagKey) === 'true') {
    summary.success = true;
    return summary;
  }

  try {
    // 1. Read local guest data
    const rawDayLogs = localStorage.getItem(STORAGE_KEYS.DAY_LOGS);
    const rawWeights = localStorage.getItem(STORAGE_KEYS.WEIGHT_ENTRIES);
    const rawPhotos = localStorage.getItem(STORAGE_KEYS.PROGRESS_PHOTOS);
    const rawWorkouts = localStorage.getItem(STORAGE_KEYS.WORKOUT_LOGS);
    const rawProfile = localStorage.getItem(STORAGE_KEYS.PROFILE);

    const localDayLogs: Record<string, DayLog> = rawDayLogs ? JSON.parse(rawDayLogs) : {};
    const localWeights: WeightEntry[] = rawWeights ? JSON.parse(rawWeights) : [];
    const localPhotos: TransformationPhoto[] = rawPhotos ? JSON.parse(rawPhotos) : [];
    const localWorkouts: WorkoutLog[] = rawWorkouts ? JSON.parse(rawWorkouts) : [];
    const localProfile: Partial<UserProfile> | null = rawProfile ? JSON.parse(rawProfile) : null;

    // Filter out seed/demo markers if present so we don't migrate sample seed data as user data
    const nonSeedWeights = localWeights.filter((w) => !w.id.startsWith('seed_wt_'));
    const nonSeedPhotos = localPhotos.filter((p) => !['photo_1', 'photo_2', 'photo_3'].includes(p.id));
    const nonSeedWorkouts = localWorkouts.filter((w) => !['wo_1', 'wo_2'].includes(w.id));

    // 2. Fetch existing cloud data for this user to avoid duplicating
    const [cloudDayLogs, cloudWeights, cloudPhotos, cloudWorkouts, cloudProfile] = await Promise.all([
      loadDayLogsCloud(uid),
      loadWeightHistoryCloud(uid),
      loadProgressPhotosCloud(uid),
      loadWorkoutLogsCloud(uid),
      loadUserProfileCloud(uid),
    ]);

    // 3. Migrate Day Logs
    for (const [date, log] of Object.entries(localDayLogs)) {
      // Don't migrate seed day log entries unless user added meals
      const isSeedMeal = log.meals.some((m) => m.id.startsWith('meal_') || m.id.startsWith('y_meal_'));
      const realMeals = isSeedMeal ? log.meals.filter((m) => !m.id.startsWith('meal_') && !m.id.startsWith('y_meal_')) : log.meals;

      if (realMeals.length > 0 || log.waterMl > 0 || log.steps > 0) {
        const existingCloudLog = cloudDayLogs[date];
        let mergedLog: DayLog = { ...log, meals: realMeals };

        if (existingCloudLog) {
          const existingMealIds = new Set(existingCloudLog.meals.map((m) => m.id));
          const newMeals = realMeals.filter((m) => !existingMealIds.has(m.id));
          mergedLog = {
            date,
            meals: [...existingCloudLog.meals, ...newMeals],
            waterMl: Math.max(existingCloudLog.waterMl, log.waterMl),
            steps: Math.max(existingCloudLog.steps, log.steps),
            notes: log.notes || existingCloudLog.notes,
          };
        }

        await saveDayLogCloud(uid, mergedLog);
        summary.dayLogsCount++;
      }
    }

    // 4. Migrate Weight Entries
    const existingWeightDates = new Set(cloudWeights.map((w) => w.date));
    for (const entry of nonSeedWeights) {
      if (!existingWeightDates.has(entry.date)) {
        await saveWeightEntryCloud(uid, entry);
        summary.weightEntriesCount++;
      }
    }

    // 5. Migrate Progress Photos (Upload base64 to Firebase Storage first)
    const existingPhotoIds = new Set(cloudPhotos.map((p) => p.id));
    for (const photo of nonSeedPhotos) {
      if (!existingPhotoIds.has(photo.id)) {
        let frontUrl = photo.frontPhotoUrl;
        let sideUrl = photo.sidePhotoUrl;
        let backUrl = photo.backPhotoUrl;

        // Convert base64 data URLs to Firebase Storage URLs
        if (frontUrl && frontUrl.startsWith('data:')) {
          frontUrl = await uploadProgressPhotoToStorage(uid, frontUrl, 'front');
        }
        if (sideUrl && sideUrl.startsWith('data:')) {
          sideUrl = await uploadProgressPhotoToStorage(uid, sideUrl, 'side');
        }
        if (backUrl && backUrl.startsWith('data:')) {
          backUrl = await uploadProgressPhotoToStorage(uid, backUrl, 'back');
        }

        const photoToSave: TransformationPhoto = {
          ...photo,
          frontPhotoUrl: frontUrl,
          sidePhotoUrl: sideUrl,
          backPhotoUrl: backUrl,
        };

        await saveProgressPhotoCloud(uid, photoToSave);
        summary.photosCount++;
      }
    }

    // 6. Migrate Workouts
    const existingWorkoutIds = new Set(cloudWorkouts.map((w) => w.id));
    for (const workout of nonSeedWorkouts) {
      if (!existingWorkoutIds.has(workout.id)) {
        await saveWorkoutLogCloud(uid, workout);
        summary.workoutsCount++;
      }
    }

    // 7. Sync Profile if cloud has no profile yet or local has updated info
    if (localProfile && (!cloudProfile || !cloudProfile.isOnboarded)) {
      await saveUserProfileCloud(uid, {
        ...(cloudProfile || {}),
        ...localProfile,
        uid,
      } as UserProfile);
    }

    // Mark migration complete so it doesn't re-run repeatedly
    localStorage.setItem(flagKey, 'true');
    summary.success = true;
  } catch (err: any) {
    console.error('Migration failed:', err);
    summary.error = err?.message || String(err);
    summary.success = false;
  }

  return summary;
}
