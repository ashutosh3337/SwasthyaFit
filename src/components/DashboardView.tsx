import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  Droplets,
  Footprints,
  Dumbbell,
  Scale,
  Sparkles,
  Camera,
  Trash2,
  Calendar,
  CheckCircle2,
  TrendingDown,
  Info,
  RefreshCw,
  Cloud,
} from 'lucide-react';
import { DayLog, LoggedMealItem, MealType, UserProfile, WorkoutLog } from '../types';
import { calculateBMI, formatDisplayDate, formatDateKey } from '../utils/nutrition';
import { INDIAN_WELLNESS_TIPS, getRandomTip } from '../data/motivationalTips';

interface DashboardViewProps {
  currentDate: string;
  onDateChange: (newDate: string) => void;
  profile: UserProfile;
  dayLog: DayLog;
  todayWorkouts: WorkoutLog[];
  streak: number;
  onOpenFoodLogger: (mealType: MealType) => void;
  onDeleteMealItem: (itemId: string) => void;
  onUpdateWater: (newWaterMl: number) => void;
  onUpdateSteps: (newSteps: number) => void;
  onOpenWeightModal: () => void;
  onOpenWorkoutModal: () => void;
  onOpenPhotoModal: () => void;
  onNavigateTab: (tab: 'dashboard' | 'journey' | 'metrics' | 'profile') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentDate,
  onDateChange,
  profile,
  dayLog,
  todayWorkouts,
  streak,
  onOpenFoodLogger,
  onDeleteMealItem,
  onUpdateWater,
  onUpdateSteps,
  onOpenWeightModal,
  onOpenWorkoutModal,
  onOpenPhotoModal,
  onNavigateTab,
}) => {
  const [tip, setTip] = useState(getRandomTip());

  // Date steppers
  const handlePrevDay = () => {
    const [y, m, d] = currentDate.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() - 1);
    onDateChange(formatDateKey(date));
  };

  const handleNextDay = () => {
    const [y, m, d] = currentDate.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() + 1);
    onDateChange(formatDateKey(date));
  };

  const handleToday = () => {
    onDateChange(formatDateKey());
  };

  // Safe numerical values with defensive fallbacks (prevents crashes on incomplete user profiles)
  const safeCalorieTarget = Math.max(500, Number(profile?.calorieTarget) || 2000);
  const safeProteinTarget = Math.max(10, Number(profile?.proteinTargetG) || 135);
  const safeCarbsTarget = Math.max(10, Number(profile?.carbsTargetG) || 215);
  const safeFatTarget = Math.max(10, Number(profile?.fatTargetG) || 55);
  const safeFiberTarget = Math.max(5, Number(profile?.fiberTargetG) || 32);
  const safeWaterTargetMl = Math.max(500, Number(profile?.waterTargetMl) || 3000);
  const safeStepTarget = Math.max(1000, Number(profile?.stepTarget) || 9000);
  const safeWeightKg = Number(profile?.weightKg) || 70;
  const safeHeightCm = Number(profile?.heightCm) || 170;
  const safeGoalWeightKg = Number(profile?.goalWeightKg) || 68;
  const safeWeightUnit = profile?.weightUnit || 'kg';

  // Safe dayLog values
  const meals = Array.isArray(dayLog?.meals) ? dayLog.meals : [];
  const safeWaterMl = Math.max(0, Number(dayLog?.waterMl) || 0);
  const safeSteps = Math.max(0, Number(dayLog?.steps) || 0);
  const safeStreak = Math.max(1, Number(streak) || 1);
  const safeWorkouts = Array.isArray(todayWorkouts) ? todayWorkouts : [];

  // Calculations for Calories & Macros
  const totalCaloriesConsumed = meals.reduce((sum, m) => sum + (Number(m?.calories) || 0), 0);
  const totalProteinConsumed = Math.round(meals.reduce((sum, m) => sum + (Number(m?.protein) || 0), 0) * 10) / 10;
  const totalCarbsConsumed = Math.round(meals.reduce((sum, m) => sum + (Number(m?.carbs) || 0), 0) * 10) / 10;
  const totalFatConsumed = Math.round(meals.reduce((sum, m) => sum + (Number(m?.fat) || 0), 0) * 10) / 10;
  const totalFiberConsumed = Math.round(meals.reduce((sum, m) => sum + (Number(m?.fiber) || 0), 0) * 10) / 10;

  const totalWorkoutBurned = safeWorkouts.reduce((sum, w) => sum + (Number(w?.caloriesBurned) || 0), 0);

  // Remaining calories
  const remainingCalories = safeCalorieTarget - totalCaloriesConsumed + totalWorkoutBurned;
  const caloriePercent = Math.min(100, Math.round((totalCaloriesConsumed / safeCalorieTarget) * 100));

  // Color state for calories:
  // Soft Sage (<90%), Burnt Orange (90%-100%), Red (>100%)
  let calorieColor = 'text-[#6e9975]';
  let calorieBarColor = 'bg-[#6e9975]';
  let calorieBorder = 'border-white/[0.08]';
  let statusBadge = 'bg-[#6e9975]/15 text-[#86b58e] border-[#6e9975]/30';
  let statusText = 'Under Target';

  if (totalCaloriesConsumed > safeCalorieTarget) {
    calorieColor = 'text-rose-400';
    calorieBarColor = 'bg-rose-500';
    calorieBorder = 'border-rose-500/30';
    statusBadge = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    statusText = 'Over Budget';
  } else if (caloriePercent >= 90) {
    calorieColor = 'text-[#e05d38]';
    calorieBarColor = 'bg-[#e05d38]';
    calorieBorder = 'border-[#e05d38]/30';
    statusBadge = 'bg-[#e05d38]/15 text-[#f58260] border-[#e05d38]/30';
    statusText = 'Optimal Calorie Target';
  }

  // BMI Info
  const bmiInfo = calculateBMI(safeWeightKg, safeHeightCm);

  // Water calculations (250ml per glass)
  const currentGlasses = Math.floor(safeWaterMl / 250);
  const targetGlasses = Math.max(1, Math.ceil(safeWaterTargetMl / 250));

  // Meals grouped by category
  const mealCategories: { type: MealType; label: string; icon: string; items: LoggedMealItem[] }[] = [
    {
      type: 'breakfast',
      label: 'Breakfast (नाश्ता)',
      icon: '🌅',
      items: meals.filter((m) => m?.mealType === 'breakfast'),
    },
    {
      type: 'lunch',
      label: 'Lunch (दोपहर का भोजन)',
      icon: '☀️',
      items: meals.filter((m) => m?.mealType === 'lunch'),
    },
    {
      type: 'snack',
      label: 'Snacks & Chai (शाम का नाश्ता)',
      icon: '☕',
      items: meals.filter((m) => m?.mealType === 'snack'),
    },
    {
      type: 'dinner',
      label: 'Dinner (रात का खाना)',
      icon: '🌙',
      items: meals.filter((m) => m?.mealType === 'dinner'),
    },
  ];

  return (
    <div className="space-y-5 pb-32 max-w-3xl mx-auto">
      {/* Date Bar & Streak Badge */}
      <div className="flex items-center justify-between bg-[#13131a] border border-white/[0.08] rounded-2xl p-2.5 shadow-md">
        <button
          onClick={handlePrevDay}
          className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.05] transition"
          aria-label="Previous day"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="text-center">
          <button
            onClick={handleToday}
            className="text-sm font-bold text-white hover:text-[#e05d38] flex items-center justify-center gap-1.5 transition"
          >
            <Calendar className="h-3.5 w-3.5 text-[#e05d38]" />
            <span>{formatDisplayDate(currentDate)}</span>
          </button>
          <span className="text-[10px] text-zinc-400 block font-mono">{currentDate}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 bg-[#d4af37]/10 border border-[#d4af37]/25 text-[#d4af37] px-2.5 py-1 rounded-xl text-xs font-bold">
            <Flame className="h-4 w-4 fill-[#d4af37]" />
            <span>{safeStreak} Day Streak</span>
          </div>

          <button
            onClick={handleNextDay}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.05] transition"
            aria-label="Next day"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Hero Calorie Summary Card (Whoop / Levels Luxury Style) */}
      <div className={`relative overflow-hidden rounded-3xl border ${calorieBorder} bg-[#13131a] p-6 shadow-2xl`}>
        {/* Subtle Ambient Glow */}
        <div className="absolute top-0 right-0 h-40 w-40 bg-gradient-to-br from-[#e05d38]/10 via-[#d4af37]/5 to-transparent blur-3xl pointer-events-none" />

        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Calorie Budget
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className={`text-4xl font-black tracking-tight ${calorieColor}`}>
                {remainingCalories}
              </span>
              <span className="text-xs font-medium text-zinc-400">kcal remaining</span>
            </div>
            <span className={`inline-flex items-center gap-1 mt-2 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusBadge}`}>
              {statusText}
            </span>
          </div>

          {/* Quick Metrics Pillars */}
          <div className="grid grid-cols-3 gap-3 text-right">
            <div>
              <div className="text-[11px] text-zinc-400">Goal</div>
              <div className="text-sm font-bold text-white">{safeCalorieTarget}</div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-400">Food</div>
              <div className="text-sm font-bold text-[#6e9975]">+{totalCaloriesConsumed}</div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-400">Burned</div>
              <div className="text-sm font-bold text-[#e05d38]">-{totalWorkoutBurned}</div>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5">
          <div className="h-2.5 w-full rounded-full bg-[#1b1b24] overflow-hidden p-0.5 border border-white/[0.04]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${calorieBarColor}`}
              style={{ width: `${Math.min(100, Math.round((totalCaloriesConsumed / (safeCalorieTarget || 1)) * 100))}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-zinc-400">
            <span>{totalCaloriesConsumed} kcal eaten</span>
            <span>{Math.round((totalCaloriesConsumed / (safeCalorieTarget || 1)) * 100)}% of daily target</span>
          </div>
        </div>

        {/* Macro Bars: Protein, Carbs, Fat, Fiber */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-4 border-t border-white/[0.06]">
          {/* Protein */}
          <div className="rounded-2xl bg-[#171720] border border-white/[0.05] p-3 shadow-inner">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-[#86b58e]">Protein</span>
              <span className="text-zinc-400 font-mono text-[11px]">
                {totalProteinConsumed}/{safeProteinTarget}g
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-[#20202c] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#6e9975]"
                style={{ width: `${Math.min(100, Math.round((totalProteinConsumed / (safeProteinTarget || 1)) * 100))}%` }}
              />
            </div>
            <span className="mt-1 block text-[10px] text-zinc-400">
              {Math.max(0, Math.round(safeProteinTarget - totalProteinConsumed))}g left
            </span>
          </div>

          {/* Carbs */}
          <div className="rounded-2xl bg-[#171720] border border-white/[0.05] p-3 shadow-inner">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-[#d4af37]">Carbs</span>
              <span className="text-zinc-400 font-mono text-[11px]">
                {totalCarbsConsumed}/{safeCarbsTarget}g
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-[#20202c] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#d4af37]"
                style={{ width: `${Math.min(100, Math.round((totalCarbsConsumed / (safeCarbsTarget || 1)) * 100))}%` }}
              />
            </div>
            <span className="mt-1 block text-[10px] text-zinc-400">
              {Math.max(0, Math.round(safeCarbsTarget - totalCarbsConsumed))}g left
            </span>
          </div>

          {/* Fat */}
          <div className="rounded-2xl bg-[#171720] border border-white/[0.05] p-3 shadow-inner">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-[#e05d38]">Fat</span>
              <span className="text-zinc-400 font-mono text-[11px]">
                {totalFatConsumed}/{safeFatTarget}g
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-[#20202c] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#e05d38]"
                style={{ width: `${Math.min(100, Math.round((totalFatConsumed / (safeFatTarget || 1)) * 100))}%` }}
              />
            </div>
            <span className="mt-1 block text-[10px] text-zinc-400">
              {Math.max(0, Math.round(safeFatTarget - totalFatConsumed))}g left
            </span>
          </div>

          {/* Fiber */}
          <div className="rounded-2xl bg-[#171720] border border-white/[0.05] p-3 shadow-inner">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-teal-400">Fiber (ICMR)</span>
              <span className="text-zinc-400 font-mono text-[11px]">
                {totalFiberConsumed}/{safeFiberTarget}g
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-[#20202c] overflow-hidden">
              <div
                className="h-full rounded-full bg-teal-500"
                style={{ width: `${Math.min(100, Math.round((totalFiberConsumed / (safeFiberTarget || 1)) * 100))}%` }}
              />
            </div>
            <span className="mt-1 block text-[10px] text-zinc-400">
              {Math.max(0, Math.round(safeFiberTarget - totalFiberConsumed))}g left
            </span>
          </div>
        </div>
      </div>

      {/* Quick Action Toolbar */}
      <div className="grid grid-cols-4 gap-2.5">
        <button
          onClick={() => onOpenFoodLogger('breakfast')}
          className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.06] bg-[#14141a] py-3 px-1 hover:border-[#e05d38]/50 hover:bg-[#1a1a24] transition active:scale-95 shadow-sm"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e05d38]/15 text-[#e05d38] mb-1">
            <Plus className="h-5 w-5" />
          </div>
          <span className="text-[11px] font-bold text-zinc-200">Log Food</span>
        </button>

        <button
          onClick={() => onUpdateWater(safeWaterMl + 250)}
          className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.06] bg-[#14141a] py-3 px-1 hover:border-sky-500/50 hover:bg-[#1a1a24] transition active:scale-95 shadow-sm"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 mb-1">
            <Droplets className="h-5 w-5" />
          </div>
          <span className="text-[11px] font-bold text-zinc-200">+250ml Water</span>
        </button>

        <button
          onClick={onOpenWeightModal}
          className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.06] bg-[#14141a] py-3 px-1 hover:border-[#d4af37]/50 hover:bg-[#1a1a24] transition active:scale-95 shadow-sm"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d4af37]/15 text-[#d4af37] mb-1">
            <Scale className="h-5 w-5" />
          </div>
          <span className="text-[11px] font-bold text-zinc-200">Log Weight</span>
        </button>

        <button
          onClick={onOpenPhotoModal}
          className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.06] bg-[#14141a] py-3 px-1 hover:border-[#6e9975]/50 hover:bg-[#1a1a24] transition active:scale-95 shadow-sm"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6e9975]/15 text-[#86b58e] mb-1">
            <Camera className="h-5 w-5" />
          </div>
          <span className="text-[11px] font-bold text-zinc-200">Add Photo</span>
        </button>
      </div>

      {/* Body Metric Quick Stats (Weight & BMI) */}
      <div className="grid grid-cols-2 gap-3">
        <div
          onClick={() => onNavigateTab('metrics')}
          className="cursor-pointer rounded-2xl border border-white/[0.08] bg-[#13131a] p-4 hover:border-white/[0.15] transition shadow-md"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Current Weight</span>
            <Scale className="h-4 w-4 text-[#d4af37]" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-white">{safeWeightKg}</span>
            <span className="text-xs text-zinc-400 font-semibold">{safeWeightUnit}</span>
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-[#6e9975] font-medium">
            <TrendingDown className="h-3.5 w-3.5" />
            <span>Target: {safeGoalWeightKg} {safeWeightUnit}</span>
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('metrics')}
          className="cursor-pointer rounded-2xl border border-white/[0.08] bg-[#13131a] p-4 hover:border-white/[0.15] transition shadow-md"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Body Mass Index (BMI)</span>
            <Info className="h-4 w-4 text-[#6e9975]" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-white">{bmiInfo.bmi}</span>
            <span
              className="text-xs font-bold px-2 py-0.5 rounded-md"
              style={{ backgroundColor: `${bmiInfo.color}20`, color: bmiInfo.color }}
            >
              {bmiInfo.status.toUpperCase()}
            </span>
          </div>
          <div className="mt-1 text-[10px] text-zinc-400 truncate">
            Asian Indian: {bmiInfo.asianCategory}
          </div>
        </div>
      </div>

      {/* Water Intake Tracker */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-5 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Droplets className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Water Intake (जल सेवन)</h3>
              <p className="text-[11px] text-zinc-400">
                {(safeWaterMl ?? 0).toLocaleString()} ml of {(safeWaterTargetMl ?? 3000).toLocaleString()} ml ({currentGlasses}/{targetGlasses} glasses)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onUpdateWater(Math.max(0, safeWaterMl - 250))}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1a1a24] text-zinc-300 font-bold hover:bg-[#222230] transition cursor-pointer"
              title="Remove 250ml"
            >
              -
            </button>
            <button
              onClick={() => onUpdateWater(safeWaterMl + 250)}
              className="flex h-8 px-3 items-center justify-center rounded-xl bg-sky-500 text-slate-950 font-bold text-xs hover:bg-sky-400 shadow-sm transition active:scale-95 cursor-pointer"
            >
              + Glass
            </button>
          </div>
        </div>

        {/* Visual Water Glasses */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {Array.from({ length: Math.min(30, Math.max(targetGlasses, currentGlasses)) }).map((_, idx) => {
            const isFilled = idx < currentGlasses;
            return (
              <button
                key={idx}
                onClick={() => onUpdateWater((idx + 1) * 250)}
                className={`flex h-8 w-8 items-center justify-center rounded-xl border text-xs font-bold transition cursor-pointer ${
                  isFilled
                    ? 'border-sky-400/50 bg-sky-500 text-slate-950 shadow-sm shadow-sky-500/20'
                    : 'border-white/[0.06] bg-[#171720] text-zinc-500 hover:border-white/[0.15]'
                }`}
                title={`Glass ${idx + 1} (${(idx + 1) * 250} ml)`}
              >
                🥛
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Counter Tracker */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-5 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6e9975]/15 text-[#86b58e]">
              <Footprints className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Daily Steps</h3>
              <p className="text-[11px] text-zinc-400">
                {(safeSteps ?? 0).toLocaleString()} / {(safeStepTarget ?? 9000).toLocaleString()} steps
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onUpdateSteps(safeSteps + 500)}
              className="rounded-xl bg-[#1a1a24] border border-white/[0.06] px-2.5 py-1 text-xs font-semibold text-zinc-300 hover:bg-[#222230] cursor-pointer"
            >
              +500
            </button>
            <button
              onClick={() => onUpdateSteps(safeSteps + 1000)}
              className="rounded-xl bg-[#6e9975]/15 text-[#86b58e] border border-[#6e9975]/30 px-3 py-1 text-xs font-bold hover:bg-[#6e9975]/25 cursor-pointer"
            >
              +1,000
            </button>
          </div>
        </div>

        <div className="mt-3.5">
          <div className="h-2 w-full rounded-full bg-[#1b1b24] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#6e9975] transition-all duration-500"
              style={{ width: `${Math.min(100, Math.round((safeSteps / (safeStepTarget || 1)) * 100))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Today's Meals Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white">Today's Meals (भोजन सूची)</h3>
          <span className="text-xs text-zinc-400">{meals.length} items logged</span>
        </div>

        <div className="space-y-3">
          {mealCategories.map((cat) => {
            const catCalories = cat.items.reduce((sum, item) => sum + (Number(item?.calories) || 0), 0);

            return (
              <div
                key={cat.type}
                className="rounded-2xl border border-white/[0.08] bg-[#13131a] overflow-hidden shadow-sm"
              >
                {/* Meal Header */}
                <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3 bg-[#171720]/70">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{cat.icon}</span>
                    <span className="text-sm font-bold text-white">{cat.label}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-[#e05d38]">{catCalories} kcal</span>
                    <button
                      onClick={() => onOpenFoodLogger(cat.type)}
                      className="flex items-center gap-1 rounded-xl bg-[#e05d38]/15 border border-[#e05d38]/30 px-2.5 py-1 text-xs font-bold text-[#f58260] hover:bg-[#e05d38]/25 transition cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                {/* Meal Items */}
                <div className="divide-y divide-white/[0.04]">
                  {cat.items.length === 0 ? (
                    <div className="py-3.5 px-4 text-xs text-zinc-500 italic flex items-center justify-between">
                      <span>No foods logged for {cat.type} yet.</span>
                      <button
                        onClick={() => onOpenFoodLogger(cat.type)}
                        className="text-[#e05d38] hover:underline not-italic font-medium cursor-pointer"
                      >
                        + Log {cat.type}
                      </button>
                    </div>
                  ) : (
                    cat.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-3.5 px-4 hover:bg-white/[0.02] transition text-xs"
                      >
                        <div className="flex-1 min-w-0 pr-3">
                          <div className="font-semibold text-zinc-100 truncate">
                            {item.name}
                            {item.hindiName && (
                              <span className="ml-1 text-[11px] text-zinc-400">({item.hindiName})</span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-zinc-400 flex items-center gap-2">
                            <span>
                              {item.quantity ?? 1} {item.unit || 'serving'} ({item.grams ?? 0}g)
                            </span>
                            <span>•</span>
                            <span className="text-[#86b58e]">P: {item.protein ?? 0}g</span>
                            <span>•</span>
                            <span className="text-[#d4af37]">C: {item.carbs ?? 0}g</span>
                            <span>•</span>
                            <span className="text-[#e05d38]">F: {item.fat ?? 0}g</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-black text-white text-xs">{item.calories ?? 0} kcal</span>
                          <button
                            onClick={() => onDeleteMealItem(item.id)}
                            className="p-1 text-zinc-500 hover:text-rose-400 rounded-md transition cursor-pointer"
                            title="Delete food item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Workouts Card */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-5 shadow-lg">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e05d38]/15 text-[#e05d38]">
              <Dumbbell className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Today's Workouts (व्यायाम)</h3>
              <p className="text-[11px] text-zinc-400">Total burned: {totalWorkoutBurned} kcal</p>
            </div>
          </div>

          <button
            onClick={onOpenWorkoutModal}
            className="flex items-center gap-1 rounded-xl bg-[#e05d38]/15 border border-[#e05d38]/30 px-3 py-1 text-xs font-bold text-[#f58260] hover:bg-[#e05d38]/25 transition cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>Log Exercise</span>
          </button>
        </div>

        {safeWorkouts.length === 0 ? (
          <div className="py-2 text-xs text-zinc-500 italic">
            No workouts logged today. Log gym, yoga, or walking to add to your burned calories!
          </div>
        ) : (
          <div className="space-y-2">
            {safeWorkouts.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between rounded-xl bg-[#181822] border border-white/[0.04] p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-zinc-100 capitalize">
                    {w.type || 'Workout'} • {w.durationMinutes ?? 0} mins
                  </div>
                  {w.notes && <div className="text-[11px] text-zinc-400">{w.notes}</div>}
                </div>
                <div className="font-black text-[#e05d38]">-{w.caloriesBurned ?? 0} kcal</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Daily Indian Wellness Tip */}
      <div className="relative rounded-2xl border border-[#d4af37]/25 bg-gradient-to-r from-[#d4af37]/10 via-[#13131a] to-transparent p-4 text-xs">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5 font-bold text-[#d4af37]">
            <Sparkles className="h-4 w-4" />
            <span>{tip.title}</span>
          </div>
          <button
            onClick={() => setTip(getRandomTip())}
            className="p-1 text-zinc-400 hover:text-white transition"
            title="Next tip"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="text-zinc-300 leading-relaxed">{tip.tip}</p>
        <span className="block mt-2 text-[10px] text-[#d4af37] font-medium">
          Source: {tip.source}
        </span>
      </div>
    </div>
  );
};
