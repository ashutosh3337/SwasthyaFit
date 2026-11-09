import React, { useState, useRef } from 'react';
import {
  User as UserIcon,
  Settings,
  Download,
  Upload,
  RefreshCw,
  FileSpreadsheet,
  Moon,
  Sun,
  ShieldCheck,
  Smartphone,
  Flame,
  Droplets,
  Heart,
  Check,
  Cloud,
  LogOut,
  LogIn,
} from 'lucide-react';
import { AppUser, UserProfile } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { exportDataAsJSON, exportMealsAsCSV, importDataFromJSON, resetToDemoData } from '../utils/storage';
import { calculateRecommendedTargets } from '../utils/nutrition';

interface ProfileViewProps {
  profile: UserProfile;
  currentUser: AppUser | null;
  onUpdateProfile: (partial: Partial<UserProfile>) => void;
  onOpenOnboarding: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onResetApp: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  currentUser,
  onUpdateProfile,
  onOpenOnboarding,
  onOpenAuth,
  onSignOut,
  onResetApp,
}) => {
  const [name, setName] = useState(profile?.name || 'User');
  const [age, setAge] = useState(profile?.age || 28);
  const [gender, setGender] = useState(profile?.gender || 'male');
  const [diet, setDiet] = useState(profile?.dietaryPreference || 'vegetarian');
  const [calorieTarget, setCalorieTarget] = useState(profile?.calorieTarget || 2000);
  const [proteinTarget, setProteinTarget] = useState(profile?.proteinTargetG || 135);
  const [carbsTarget, setCarbsTarget] = useState(profile?.carbsTargetG || 215);
  const [fatTarget, setFatTarget] = useState(profile?.fatTargetG || 55);
  const [waterTarget, setWaterTarget] = useState(profile?.waterTargetMl || 3000);
  const [stepTarget, setStepTarget] = useState(profile?.stepTarget || 9000);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name,
      age: Number(age) || 25,
      gender,
      dietaryPreference: diet,
      calorieTarget: Number(calorieTarget) || 2000,
      proteinTargetG: Number(proteinTarget) || 120,
      carbsTargetG: Number(carbsTarget) || 220,
      fatTargetG: Number(fatTarget) || 55,
      waterTargetMl: Number(waterTarget) || 3000,
      stepTarget: Number(stepTarget) || 8000,
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleRecalculateGoals = () => {
    const recommended = calculateRecommendedTargets({
      gender,
      age,
      weightKg: profile.weightKg,
      heightCm: profile.heightCm,
      activityLevel: profile.activityLevel,
      goalType: profile.goalType,
      targetPaceKgPerWeek: profile.targetPaceKgPerWeek,
      dietaryPreference: diet,
    });

    setCalorieTarget(recommended.calorieTarget);
    setProteinTarget(recommended.proteinTargetG);
    setCarbsTarget(recommended.carbsTargetG);
    setFatTarget(recommended.fatTargetG);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        const ok = importDataFromJSON(content);
        if (ok) {
          alert('Data imported successfully! The app will refresh.');
          window.location.reload();
        } else {
          alert('Invalid backup JSON file.');
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5 pb-32 max-w-3xl mx-auto">
      {/* Profile Header & Account Cloud Card */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-4 sm:p-6 shadow-xl space-y-4 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#e05d38] via-[#d4af37] to-[#6e9975] text-white font-black text-xl sm:text-2xl shadow-lg shadow-[#e05d38]/15 shrink-0">
              {profile.name ? profile.name[0].toUpperCase() : 'S'}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg sm:text-xl font-black text-white truncate">{profile.name}</h2>
              <p className="text-xs text-zinc-400 capitalize truncate">
                {profile.gender} • {profile.age} yrs • {profile.dietaryPreference.replace('_', ' ')}
              </p>
              {currentUser ? (
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-emerald-400 font-semibold min-w-0">
                  <Cloud className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate break-all">
                    Linked to: {currentUser.email || currentUser.phoneNumber || 'Cloud Account'}
                  </span>
                </div>
              ) : (
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <span>Guest Mode (Local Storage Only)</span>
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0 flex items-center sm:self-auto">
            {currentUser ? (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:text-rose-400 hover:border-rose-500/30 transition cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e05d38] to-[#f0714c] px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-[#e05d38]/20 hover:from-[#d05330] hover:to-[#e06340] transition cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In / Link Account</span>
              </button>
            )}
          </div>
        </div>

        {/* Cloud Status Banner */}
        {currentUser ? (
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-3 flex items-center gap-2.5 text-xs text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              All your Indian food logs, weigh-ins, and progress photos are stored in Firebase Firestore and automatically restored across devices.
            </span>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#d4af37]/30 bg-[#d4af37]/5 p-3 flex items-center justify-between gap-2.5 text-xs text-[#e5c158]">
            <div className="flex items-center gap-2">
              <Cloud className="h-4 w-4 shrink-0 text-[#d4af37]" />
              <span>Sign in with Google or Email to enable automatic cloud backup.</span>
            </div>
            <button
              onClick={onOpenAuth}
              className="underline font-bold text-white shrink-0 ml-2"
            >
              Sign In
            </button>
          </div>
        )}
      </div>

      {/* PWA Home Screen Installation Section */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-5 space-y-3 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Smartphone className="h-4 w-4 text-[#e05d38]" />
            <span>Install SwasthyaFit PWA App</span>
          </div>
          <span className="rounded-md bg-[#e05d38]/10 text-[#e05d38] px-2 py-0.5 text-[10px] font-bold border border-[#e05d38]/20">
            Mobile & Desktop
          </span>
        </div>
        <p className="text-xs text-zinc-400">
          Install this progressive web app onto your Android home screen or iOS Safari for instant
          offline loading, full-screen view, and native performance.
        </p>
        <PWAInstallButton variant="settings" />
      </div>

      {/* Form: Goals & Targets */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Settings className="h-4 w-4 text-[#e05d38]" />
            Nutrition Goals & Preferences
          </h3>

          <button
            type="button"
            onClick={handleRecalculateGoals}
            className="flex items-center gap-1 text-xs font-bold text-[#e05d38] hover:underline"
            title="Auto-calculate using Mifflin-St Jeor formula"
          >
            <RefreshCw className="h-3 w-3" />
            Recalculate Targets
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Your Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-white/[0.08] bg-[#171720] px-3.5 py-2.5 text-xs text-white focus:border-[#e05d38] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Dietary Preference
            </label>
            <select
              value={diet}
              onChange={(e) => setDiet(e.target.value as any)}
              className="w-full rounded-xl border border-white/[0.08] bg-[#171720] px-3.5 py-2.5 text-xs text-white focus:border-[#e05d38] focus:outline-none"
            >
              <option value="vegetarian">Vegetarian (शाकाहारी)</option>
              <option value="eggetarian">Eggetarian</option>
              <option value="non_vegetarian">Non-Vegetarian</option>
              <option value="jain">Jain / Sattvic (No Onion/Garlic)</option>
              <option value="vegan">Vegan (Plant Based)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Daily Calories (kcal)
            </label>
            <input
              type="number"
              value={calorieTarget}
              onChange={(e) => setCalorieTarget(Number(e.target.value))}
              className="w-full rounded-xl border border-white/[0.08] bg-[#171720] px-3 py-2 text-sm font-bold text-[#e05d38] focus:border-[#e05d38] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Protein (g)</label>
            <input
              type="number"
              value={proteinTarget}
              onChange={(e) => setProteinTarget(Number(e.target.value))}
              className="w-full rounded-xl border border-white/[0.08] bg-[#171720] px-3 py-2 text-sm font-bold text-[#86b58e] focus:border-[#e05d38] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Carbs (g)</label>
            <input
              type="number"
              value={carbsTarget}
              onChange={(e) => setCarbsTarget(Number(e.target.value))}
              className="w-full rounded-xl border border-white/[0.08] bg-[#171720] px-3 py-2 text-sm font-bold text-[#d4af37] focus:border-[#e05d38] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Fat (g)</label>
            <input
              type="number"
              value={fatTarget}
              onChange={(e) => setFatTarget(Number(e.target.value))}
              className="w-full rounded-xl border border-white/[0.08] bg-[#171720] px-3 py-2 text-sm font-bold text-white focus:border-[#e05d38] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Water Target (ml)
            </label>
            <input
              type="number"
              step="250"
              value={waterTarget}
              onChange={(e) => setWaterTarget(Number(e.target.value))}
              className="w-full rounded-xl border border-white/[0.08] bg-[#171720] px-3 py-2 text-xs font-bold text-sky-400 focus:border-[#e05d38] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Daily Step Target
            </label>
            <input
              type="number"
              step="500"
              value={stepTarget}
              onChange={(e) => setStepTarget(Number(e.target.value))}
              className="w-full rounded-xl border border-white/[0.08] bg-[#171720] px-3 py-2 text-xs font-bold text-white focus:border-[#e05d38] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="submit"
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e05d38] to-[#f0714c] px-6 py-2.5 text-xs font-bold text-white hover:from-[#d05330] hover:to-[#e06340] transition shadow-md shadow-[#e05d38]/20"
          >
            {savedSuccess ? (
              <>
                <Check className="h-4 w-4" />
                <span>Saved & Synced!</span>
              </>
            ) : (
              <span>Save Goals & Targets</span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenOnboarding}
            className="text-xs text-zinc-400 hover:text-white transition"
          >
            Rerun Onboarding Wizard
          </button>
        </div>
      </form>

      {/* Data Backup & Export Section */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-white">Data Portability & Export</h3>
        <p className="text-xs text-zinc-400">
          Your fitness and nutrition data belongs strictly to you. Export full backups or CSV files for Excel anytime.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={exportDataAsJSON}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#171720] p-3 text-xs font-semibold text-zinc-200 hover:bg-[#20202c] transition"
          >
            <Download className="h-4 w-4 text-[#e05d38]" />
            <span>Export Complete JSON Backup</span>
          </button>

          <button
            onClick={exportMealsAsCSV}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#171720] p-3 text-xs font-semibold text-zinc-200 hover:bg-[#20202c] transition"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#86b58e]" />
            <span>Export Meal Logs (CSV / Excel)</span>
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.06] pt-4">
          <div>
            <span className="text-xs font-semibold text-zinc-300">Restore from Backup</span>
            <p className="text-[11px] text-zinc-500">Upload a previously saved JSON file</p>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            accept=".json"
            onChange={handleFileImport}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#171720] px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-[#20202c] transition"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Choose Backup File</span>
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.06] pt-4">
          <div>
            <span className="text-xs font-semibold text-rose-400">Reset Demo Data</span>
            <p className="text-[11px] text-zinc-500">Reset everything back to initial seed data</p>
          </div>

          <button
            onClick={() => {
              if (confirm('Are you sure you want to reset back to initial demo data?')) {
                resetToDemoData();
                onResetApp();
              }
            }}
            className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition"
          >
            Reset to Demo
          </button>
        </div>
      </div>
    </div>
  );
};
