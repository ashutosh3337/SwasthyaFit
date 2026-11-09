/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from './firebase/config';
import {
  saveUserProfileCloud,
  loadUserProfileCloud,
  saveDayLogCloud,
  loadDayLogsCloud,
  saveWeightEntryCloud,
  loadWeightHistoryCloud,
  deleteWeightEntryCloud,
  saveProgressPhotoCloud,
  loadProgressPhotosCloud,
  deleteProgressPhotoCloud,
  saveWorkoutLogCloud,
  loadWorkoutLogsCloud,
} from './firebase/firestoreService';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { DashboardView } from './components/DashboardView';
import { ProgressJourneyView } from './components/ProgressJourneyView';
import { BodyMetricsView } from './components/BodyMetricsView';
import { ProfileView } from './components/ProfileView';
import { FoodLoggerModal } from './components/FoodLoggerModal';
import { LogWeightModal } from './components/LogWeightModal';
import { WorkoutModal } from './components/WorkoutModal';
import { AddProgressPhotoModal } from './components/AddProgressPhotoModal';
import { OnboardingModal } from './components/OnboardingModal';
import { AuthModal } from './components/AuthModal';
import { LoginScreen } from './components/LoginScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { migrateGuestDataToCloud } from './utils/migration';
import {
  AppUser,
  DayLog,
  LoggedMealItem,
  MealType,
  TransformationPhoto,
  UserProfile,
  WeightEntry,
  WorkoutLog,
} from './types';
import {
  addMealToDay,
  addProgressPhoto,
  addWeightEntry,
  addWorkoutLog,
  calculateStreak,
  clearStoredUserSession,
  copyPreviousDayMeals,
  deleteProgressPhoto,
  deleteWeightEntry,
  DEFAULT_PROFILE,
  getDayLog,
  getDayLogs,
  getProfile,
  getProgressPhotos,
  getStoredUserSession,
  getWeightHistory,
  getWorkoutLogs,
  removeMealFromDay,
  saveDayLogs,
  saveProfile,
  saveProgressPhotos,
  saveStoredUserSession,
  saveWeightHistory,
  saveWorkoutLogs,
  updateDayLog,
} from './utils/storage';
import { formatDateKey } from './utils/nutrition';
import { Cloud, RefreshCw, ShieldCheck, Flame } from 'lucide-react';

export default function App() {
  // Navigation active tab
  const [activeTab, setActiveTab] = useState<'dashboard' | 'journey' | 'metrics' | 'profile'>('dashboard');

  // Currently inspected date (default today)
  const [currentDate, setCurrentDate] = useState<string>(formatDateKey());

  // User Session & Firebase Auth State
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => getStoredUserSession());
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(() => !getStoredUserSession());
  const [isCloudRestoring, setIsCloudRestoring] = useState(false);
  const [isGuestMode, setIsGuestMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      return p.get('guest') === '1';
    }
    return false;
  });

  // Core application state
  const [profile, setProfile] = useState<UserProfile>(getProfile);
  const [dayLogs, setDayLogs] = useState<Record<string, DayLog>>(getDayLogs);
  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>(getWeightHistory);
  const [progressPhotos, setProgressPhotos] = useState<TransformationPhoto[]>(getProgressPhotos);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>(getWorkoutLogs);

  // Modals visibility
  const [isFoodModalOpen, setIsFoodModalOpen] = useState(false);
  const [selectedMealSlot, setSelectedMealSlot] = useState<MealType>('breakfast');

  const [isWeightModalOpen, setIsWeightModalOpen] = useState(false);
  const [isWorkoutModalOpen, setIsWorkoutModalOpen] = useState(false);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Theme state
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Listen to Firebase Auth state (e.g. Google Sign-In or restore)
  useEffect(() => {
    // Safety fallback: Never keep the screen in a loading state for more than 1.2s
    const safetyTimeout = setTimeout(() => {
      setIsAuthLoading(false);
    }, 1200);

    let unsubscribe = () => {};
    try {
      unsubscribe = onAuthStateChanged(
        auth,
        (fbUser) => {
          clearTimeout(safetyTimeout);
          setIsAuthLoading(false);
          if (fbUser) {
            const appUser: AppUser = {
              uid: fbUser.uid,
              email: fbUser.email,
              displayName: fbUser.displayName,
              photoURL: fbUser.photoURL,
              phoneNumber: fbUser.phoneNumber,
            };
            setCurrentUser(appUser);
            saveStoredUserSession(appUser);
          }
        },
        (error) => {
          console.warn('Firebase Auth state listener error:', error);
          clearTimeout(safetyTimeout);
          setIsAuthLoading(false);
        }
      );
    } catch (err) {
      console.warn('Error attaching Firebase onAuthStateChanged:', err);
      clearTimeout(safetyTimeout);
      setIsAuthLoading(false);
    }

    return () => {
      clearTimeout(safetyTimeout);
      unsubscribe();
    };
  }, []);

  const [syncToastMessage, setSyncToastMessage] = useState<string | null>(null);

  const showSyncToast = (msg: string) => {
    setSyncToastMessage(msg);
    setTimeout(() => {
      setSyncToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  // Sync / restore cloud data when user session is active
  useEffect(() => {
    if (!currentUser?.uid) return;

    let isMounted = true;
    setIsCloudRestoring(true);

    const performSync = async () => {
      try {
        // Step 1: Migrate any guest entries safely to Firestore under this UID
        const migrationResult = await migrateGuestDataToCloud(currentUser.uid);
        if (migrationResult.success && (migrationResult.dayLogsCount > 0 || migrationResult.weightEntriesCount > 0 || migrationResult.photosCount > 0)) {
          showSyncToast(`Synced ${migrationResult.dayLogsCount + migrationResult.weightEntriesCount + migrationResult.photosCount} items from guest mode to your account.`);
        }

        // Step 2: Fetch user cloud documents
        const [cloudProfile, cloudDayLogs, cloudWeights, cloudPhotos, cloudWorkouts] = await Promise.all([
          loadUserProfileCloud(currentUser.uid),
          loadDayLogsCloud(currentUser.uid),
          loadWeightHistoryCloud(currentUser.uid),
          loadProgressPhotosCloud(currentUser.uid),
          loadWorkoutLogsCloud(currentUser.uid),
        ]);

        if (!isMounted) return;

        if (cloudProfile) {
          const mergedProfile: UserProfile = {
            ...DEFAULT_PROFILE,
            ...cloudProfile,
            uid: currentUser.uid,
          };
          setProfile(mergedProfile);
          saveProfile(mergedProfile);
        } else {
          const initialCloudProfile: UserProfile = {
            ...DEFAULT_PROFILE,
            ...profile,
            name: currentUser.displayName || profile.name || 'Fitness Member',
            email: currentUser.email || undefined,
            uid: currentUser.uid,
          };
          setProfile(initialCloudProfile);
          saveProfile(initialCloudProfile);
          await saveUserProfileCloud(currentUser.uid, initialCloudProfile).catch(console.warn);
        }

        // Update day logs (clean empty if no cloud logs)
        if (cloudDayLogs && Object.keys(cloudDayLogs).length > 0) {
          setDayLogs(cloudDayLogs);
          saveDayLogs(cloudDayLogs);
        }

        // Update weights
        if (cloudWeights && cloudWeights.length > 0) {
          setWeightHistory(cloudWeights);
          saveWeightHistory(cloudWeights);
        }

        // Update photos
        if (cloudPhotos && cloudPhotos.length > 0) {
          setProgressPhotos(cloudPhotos);
          saveProgressPhotos(cloudPhotos);
        }

        // Update workouts
        if (cloudWorkouts && cloudWorkouts.length > 0) {
          setWorkoutLogs(cloudWorkouts);
          saveWorkoutLogs(cloudWorkouts);
        }
      } catch (err) {
        console.warn('Cloud sync error note:', err);
        showSyncToast('Offline or sync pending. Local data preserved.');
      } finally {
        if (isMounted) setIsCloudRestoring(false);
      }
    };

    performSync();

    return () => {
      isMounted = false;
    };
  }, [currentUser?.uid]);

  // Check URL params for ?autostart=1 or initial onboarding
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart');
    if (!profile.isOnboarded && autostart !== '1') {
      setIsOnboardingOpen(true);
    }
  }, [profile.isOnboarded]);

  const handleToggleTheme = () => {
    const nextTheme: 'dark' | 'light' = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  };

  // Day log for the active date
  const activeDayLog = useMemo(() => {
    return (
      dayLogs[currentDate] || {
        date: currentDate,
        meals: [],
        waterMl: 0,
        steps: 0,
      }
    );
  }, [dayLogs, currentDate]);

  // Workouts for active date
  const todayWorkouts = useMemo(() => {
    return workoutLogs.filter((w) => w.date === currentDate);
  }, [workoutLogs, currentDate]);

  // Streak counter
  const streakCount = useMemo(() => {
    return calculateStreak(dayLogs);
  }, [dayLogs]);

  // ---------------- Handlers with Cloud Sync ----------------

  const handleOpenFoodLogger = (mealType: MealType = 'breakfast') => {
    setSelectedMealSlot(mealType);
    setIsFoodModalOpen(true);
  };

  const handleAddMeal = (item: LoggedMealItem) => {
    const updated = addMealToDay(currentDate, item);
    setDayLogs((prev) => ({ ...prev, [currentDate]: updated }));

    // Sync to cloud if user is logged in
    if (currentUser) {
      saveDayLogCloud(currentUser.uid, updated).catch(console.warn);
    }
  };

  const handleDeleteMeal = (itemId: string) => {
    const updated = removeMealFromDay(currentDate, itemId);
    setDayLogs((prev) => ({ ...prev, [currentDate]: updated }));

    if (currentUser) {
      saveDayLogCloud(currentUser.uid, updated).catch(console.warn);
    }
  };

  const handleUpdateWater = (newWaterMl: number) => {
    const updated = updateDayLog(currentDate, { waterMl: newWaterMl });
    setDayLogs((prev) => ({ ...prev, [currentDate]: updated }));

    if (currentUser) {
      saveDayLogCloud(currentUser.uid, updated).catch(console.warn);
    }
  };

  const handleUpdateSteps = (newSteps: number) => {
    const updated = updateDayLog(currentDate, { steps: newSteps });
    setDayLogs((prev) => ({ ...prev, [currentDate]: updated }));

    if (currentUser) {
      saveDayLogCloud(currentUser.uid, updated).catch(console.warn);
    }
  };

  const handleCopyPreviousDay = () => {
    const [y, m, d] = currentDate.split('-').map(Number);
    const prevDate = new Date(y, m - 1, d);
    prevDate.setDate(prevDate.getDate() - 1);
    const prevDateKey = formatDateKey(prevDate);

    const updated = copyPreviousDayMeals(currentDate, prevDateKey);
    setDayLogs((prev) => ({ ...prev, [currentDate]: updated }));

    if (currentUser) {
      saveDayLogCloud(currentUser.uid, updated).catch(console.warn);
    }
  };

  const handleSaveWeight = (weightKg: number, dateStr?: string, notes?: string) => {
    const updated = addWeightEntry(weightKg, dateStr, notes);
    setWeightHistory(updated);
    setProfile((prev) => ({ ...prev, weightKg }));

    if (currentUser) {
      const latestEntry = updated[updated.length - 1];
      if (latestEntry) {
        saveWeightEntryCloud(currentUser.uid, latestEntry).catch(console.warn);
      }
      saveUserProfileCloud(currentUser.uid, { ...profile, weightKg }).catch(console.warn);
    }
  };

  const handleDeleteWeight = (id: string) => {
    const updated = deleteWeightEntry(id);
    setWeightHistory(updated);

    if (currentUser) {
      deleteWeightEntryCloud(currentUser.uid, id).catch(console.warn);
    }
  };

  const handleAddWorkout = (workout: Omit<WorkoutLog, 'id'>) => {
    const updated = addWorkoutLog(workout);
    setWorkoutLogs(updated);

    if (currentUser && updated[0]) {
      saveWorkoutLogCloud(currentUser.uid, updated[0]).catch(console.warn);
    }
  };

  const handleSavePhoto = (photo: Omit<TransformationPhoto, 'id'>) => {
    const updated = addProgressPhoto(photo);
    setProgressPhotos(updated);

    if (currentUser && updated[updated.length - 1]) {
      saveProgressPhotoCloud(currentUser.uid, updated[updated.length - 1]).catch(console.warn);
    }
  };

  const handleDeletePhoto = (id: string) => {
    const updated = deleteProgressPhoto(id);
    setProgressPhotos(updated);

    if (currentUser) {
      deleteProgressPhotoCloud(currentUser.uid, id).catch(console.warn);
    }
  };

  const handleUpdateProfile = (partial: Partial<UserProfile>) => {
    const updated = { ...profile, ...partial };
    setProfile(updated);
    saveProfile(updated);

    if (currentUser) {
      saveUserProfileCloud(currentUser.uid, updated).catch(console.warn);
    }
  };

  const handleToggleFavorite = (foodId: string) => {
    const favs = profile.favorites || [];
    const exists = favs.includes(foodId);
    const nextFavs = exists ? favs.filter((id) => id !== foodId) : [...favs, foodId];
    handleUpdateProfile({ favorites: nextFavs });
  };

  const handleCompleteOnboarding = (newProfile: UserProfile) => {
    setProfile(newProfile);
    saveProfile(newProfile);
    setIsOnboardingOpen(false);

    if (currentUser) {
      saveUserProfileCloud(currentUser.uid, newProfile).catch(console.warn);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.warn('Sign out warning:', err);
    }
    clearStoredUserSession();
    setCurrentUser(null);
    setIsGuestMode(false);
  };

  const handleResetApp = () => {
    setProfile(getProfile());
    setDayLogs(getDayLogs());
    setWeightHistory(getWeightHistory());
    setProgressPhotos(getProgressPhotos());
    setWorkoutLogs(getWorkoutLogs());
    setCurrentDate(formatDateKey());
  };

  // 1. Initial Auth Loading State
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#0c0c10] text-[#f4f4f6] flex flex-col items-center justify-center p-6 selection:bg-[#e05d38]">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#e05d38] to-[#993b1d] p-0.5 flex items-center justify-center shadow-xl shadow-[#e05d38]/20 animate-pulse mb-4">
          <div className="w-full h-full bg-[#13131a] rounded-[14px] flex items-center justify-center">
            <Flame className="w-8 h-8 text-[#e05d38]" />
          </div>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-white">
          Swasthya<span className="text-[#e05d38]">Fit</span>
        </h2>
        <div className="flex items-center gap-2 text-xs text-[#8c8c9e] mt-3">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#e05d38]" />
          <span>Initializing secure fitness workspace...</span>
        </div>
        <button
          type="button"
          onClick={() => setIsAuthLoading(false)}
          className="mt-6 text-xs text-[#8c8c9e] hover:text-[#e05d38] underline transition cursor-pointer"
        >
          Skip waiting & open login screen
        </button>
      </div>
    );
  }

  // 2. Mandatory Login Screen First: Display login interface first when app opens
  if (!currentUser && !isGuestMode) {
    return (
      <LoginScreen
        onAuthSuccess={(user) => {
          setCurrentUser(user);
        }}
        onContinueAsGuest={() => {
          setIsGuestMode(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0c10] text-[#f4f4f6] antialiased flex flex-col selection:bg-[#e05d38] selection:text-white">
      {/* Offline Status Alert Banner */}
      <OfflineIndicator />

      {/* Cloud Restoration Banner */}
      {isCloudRestoring && (
        <div className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-[#e05d38]/90 text-white text-xs font-semibold py-2 px-4 shadow-lg backdrop-blur-md">
          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          <span>Restoring your personalized fitness data from Firebase Cloud...</span>
        </div>
      )}

      {/* Top App Header */}
      <Navbar
        profile={profile}
        currentUser={currentUser}
        streak={streakCount}
        currentTheme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenProfile={() => setActiveTab('profile')}
        onOpenAuth={() => setIsAuthModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 px-4 pt-4 pb-20 max-w-3xl w-full mx-auto">
        {activeTab === 'dashboard' && (
          <DashboardView
            currentDate={currentDate}
            onDateChange={setCurrentDate}
            profile={profile}
            dayLog={activeDayLog}
            todayWorkouts={todayWorkouts}
            streak={streakCount}
            onOpenFoodLogger={handleOpenFoodLogger}
            onDeleteMealItem={handleDeleteMeal}
            onUpdateWater={handleUpdateWater}
            onUpdateSteps={handleUpdateSteps}
            onOpenWeightModal={() => setIsWeightModalOpen(true)}
            onOpenWorkoutModal={() => setIsWorkoutModalOpen(true)}
            onOpenPhotoModal={() => setIsPhotoModalOpen(true)}
            onNavigateTab={setActiveTab}
            onUpdateProfile={handleUpdateProfile}
          />
        )}

        {activeTab === 'journey' && (
          <ProgressJourneyView
            photos={progressPhotos}
            profile={profile}
            onOpenAddPhoto={() => setIsPhotoModalOpen(true)}
            onDeletePhoto={handleDeletePhoto}
          />
        )}

        {activeTab === 'metrics' && (
          <BodyMetricsView
            profile={profile}
            weightHistory={weightHistory}
            onOpenWeightModal={() => setIsWeightModalOpen(true)}
            onDeleteWeight={handleDeleteWeight}
            onUpdateProfile={handleUpdateProfile}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            profile={profile}
            currentUser={currentUser}
            onUpdateProfile={handleUpdateProfile}
            onOpenOnboarding={() => setIsOnboardingOpen(true)}
            onOpenAuth={() => setIsAuthModalOpen(true)}
            onSignOut={handleSignOut}
            onResetApp={handleResetApp}
          />
        )}
      </main>

      {/* Mobile-first Bottom Navigation Bar */}
      {!isFoodModalOpen && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenFoodLogger={() => handleOpenFoodLogger('breakfast')}
        />
      )}

      {/* Global Modals */}
      <FoodLoggerModal
        isOpen={isFoodModalOpen}
        onClose={() => setIsFoodModalOpen(false)}
        onAddMeal={handleAddMeal}
        initialMealType={selectedMealSlot}
        onCopyPreviousDay={handleCopyPreviousDay}
        favoriteIds={profile.favorites || []}
        onToggleFavorite={handleToggleFavorite}
      />

      <LogWeightModal
        isOpen={isWeightModalOpen}
        onClose={() => setIsWeightModalOpen(false)}
        onSaveWeight={handleSaveWeight}
        currentWeightKg={profile.weightKg}
        initialDate={currentDate}
      />

      <WorkoutModal
        isOpen={isWorkoutModalOpen}
        onClose={() => setIsWorkoutModalOpen(false)}
        onAddWorkout={handleAddWorkout}
        currentDate={currentDate}
      />

      <AddProgressPhotoModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
        onSavePhoto={handleSavePhoto}
        currentWeightKg={profile.weightKg}
        existingCount={progressPhotos.length}
        userId={currentUser?.uid}
      />

      <OnboardingModal
        isOpen={isOnboardingOpen}
        onComplete={handleCompleteOnboarding}
        initialProfile={profile}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
        }}
      />

      {/* Sync Toast Notification */}
      {syncToastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-2xl bg-[#1e1e28] border border-[#e05d38]/40 px-4 py-2.5 text-xs text-white shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Cloud className="h-4 w-4 text-[#e05d38] shrink-0" />
          <span>{syncToastMessage}</span>
        </div>
      )}
    </div>
  );
}
