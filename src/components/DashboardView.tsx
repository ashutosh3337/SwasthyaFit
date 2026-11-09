import React, { useState, useMemo } from 'react';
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
  Calendar as CalendarIcon,
  TrendingDown,
  Info,
  RefreshCw,
  Utensils,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { DayLog, LoggedMealItem, MealType, UserProfile, WorkoutLog } from '../types';
import { calculateBMI, formatDisplayDate, formatDateKey } from '../utils/nutrition';
import { getRandomTip } from '../data/motivationalTips';
import { StepTrackingModal } from './StepTrackingModal';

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
  onUpdateProfile?: (partial: Partial<UserProfile>) => void;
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
  onUpdateProfile,
}) => {
  const [tip, setTip] = useState(getRandomTip());
  const [collapsedMeals, setCollapsedMeals] = useState<Record<string, boolean>>({});
  const [isStepsModalOpen, setIsStepsModalOpen] = useState(false);

  const toggleMealCollapse = (type: string) => {
    setCollapsedMeals((prev) => ({ ...prev, [type]: !prev[type] }));
  };

  // Safe numerical values with defensive fallbacks (prevents crashes on incomplete user profiles)
  const safeCalorieTarget = Math.max(500, Number(profile?.calorieTarget) || 2000);
  const safeProteinTarget = Math.max(10, Number(profile?.proteinTargetG) || 120);
  const safeCarbsTarget = Math.max(10, Number(profile?.carbsTargetG) || 220);
  const safeFatTarget = Math.max(10, Number(profile?.fatTargetG) || 55);
  const safeFiberTarget = Math.max(5, Number(profile?.fiberTargetG) || 30);
  const safeWaterTargetMl = Math.max(500, Number(profile?.waterTargetMl) || 3000);
  const safeStepTarget = Math.max(1000, Number(profile?.stepTarget) || 8000);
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
  const safeStepPercent = Math.min(100, Math.round((safeSteps / (safeStepTarget || 1)) * 100));

  // Calculations for Calories & Macros
  const totalCaloriesConsumed = meals.reduce((sum, m) => sum + (Number(m?.calories) || 0), 0);
  const totalProteinConsumed = Math.round(meals.reduce((sum, m) => sum + (Number(m?.protein) || 0), 0) * 10) / 10;
  const totalCarbsConsumed = Math.round(meals.reduce((sum, m) => sum + (Number(m?.carbs) || 0), 0) * 10) / 10;
  const totalFatConsumed = Math.round(meals.reduce((sum, m) => sum + (Number(m?.fat) || 0), 0) * 10) / 10;
  const totalFiberConsumed = Math.round(meals.reduce((sum, m) => sum + (Number(m?.fiber) || 0), 0) * 10) / 10;
  const totalWorkoutBurned = safeWorkouts.reduce((sum, w) => sum + (Number(w?.caloriesBurned) || 0), 0);

  // Remaining calories
  const remainingCalories = safeCalorieTarget - totalCaloriesConsumed + totalWorkoutBurned;
  const isOverBudget = remainingCalories < 0;
  const caloriePercent = Math.min(100, Math.round((totalCaloriesConsumed / (safeCalorieTarget || 1)) * 100));

  // Date management: previous, today, next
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

  const isTodayActive = currentDate === formatDateKey();

  // Dynamic greeting based on current local hour
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  // Display user first name
  const firstName = useMemo(() => {
    const raw = profile?.name?.trim();
    if (!raw || raw === 'Fitness Member') return 'there';
    return raw.split(' ')[0];
  }, [profile?.name]);

  // BMI Info (Asian-Indian ICMR calibrated)
  const bmiInfo = calculateBMI(safeWeightKg, safeHeightCm);

  // Water calculations (250ml standard glass)
  const currentGlasses = Math.floor(safeWaterMl / 250);
  const targetGlasses = Math.max(1, Math.ceil(safeWaterTargetMl / 250));

  // Circular gauge parameters for Calorie Hero (SVG arc)
  const radius = 86;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, caloriePercent)) / 100) * circumference;

  // Weight delta to goal
  const weightToGoal = Math.round((safeWeightKg - safeGoalWeightKg) * 10) / 10;

  // Meal categories with Hindi titles
  const mealCategories: { type: MealType; label: string; hindi: string; icon: string; items: LoggedMealItem[] }[] = [
    {
      type: 'breakfast',
      label: 'Breakfast',
      hindi: 'नाश्ता',
      icon: '🌅',
      items: meals.filter((m) => m?.mealType === 'breakfast'),
    },
    {
      type: 'lunch',
      label: 'Lunch',
      hindi: 'दोपहर का भोजन',
      icon: '☀️',
      items: meals.filter((m) => m?.mealType === 'lunch'),
    },
    {
      type: 'snack',
      label: 'Snacks & Chai',
      hindi: 'शाम का नाश्ता',
      icon: '☕',
      items: meals.filter((m) => m?.mealType === 'snack'),
    },
    {
      type: 'dinner',
      label: 'Dinner',
      hindi: 'रात का खाना',
      icon: '🌙',
      items: meals.filter((m) => m?.mealType === 'dinner'),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5 pb-32 max-w-3xl mx-auto selection:bg-[#e05d38] selection:text-white">
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER: Compact Greeting, Date Navigation & Streak
          ───────────────────────────────────────────────────────────── */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#13131a] border border-white/[0.07] rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-sm">
        {/* User Greeting */}
        <div className="flex items-center justify-between sm:justify-start gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#8c8c9e] font-medium tracking-wide">
                {greeting},
              </span>
              <span className="text-xs font-bold text-white tracking-tight">
                {firstName}
              </span>
            </div>
            <h1 className="text-base sm:text-lg font-bold text-white tracking-tight leading-snug">
              Today's Architecture
            </h1>
          </div>

          {/* Streak Badge on Mobile */}
          <div className="sm:hidden flex items-center gap-1.5 bg-[#e05d38]/10 border border-[#e05d38]/20 px-2.5 py-1 rounded-xl text-xs font-semibold text-[#e05d38]">
            <Flame className="w-3.5 h-3.5 fill-[#e05d38] text-[#e05d38]" />
            <span className="font-mono tabular-nums">{safeStreak}d</span>
          </div>
        </div>

        {/* Date Selector Controls */}
        <div className="flex items-center justify-between sm:justify-end gap-2 border-t sm:border-t-0 border-white/[0.05] pt-2 sm:pt-0">
          <div className="flex items-center bg-[#181822] border border-white/[0.06] rounded-xl p-0.5">
            <button
              type="button"
              onClick={handlePrevDay}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#8c8c9e] hover:text-white hover:bg-white/[0.06] active:scale-95 transition cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleToday}
              className={`px-3 py-1 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                isTodayActive
                  ? 'bg-[#e05d38] text-white shadow-sm shadow-[#e05d38]/20'
                  : 'text-[#8c8c9e] hover:text-white'
              }`}
            >
              <CalendarIcon className="w-3 h-3" />
              <span>{isTodayActive ? 'Today' : formatDisplayDate(currentDate)}</span>
            </button>

            <button
              type="button"
              onClick={handleNextDay}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#8c8c9e] hover:text-white hover:bg-white/[0.06] active:scale-95 transition cursor-pointer"
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Desktop Streak Indicator */}
          <div className="hidden sm:flex items-center gap-1.5 bg-[#e05d38]/10 border border-[#e05d38]/20 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#e05d38]">
            <Flame className="w-4 h-4 fill-[#e05d38] text-[#e05d38]" />
            <span className="font-mono tabular-nums">{safeStreak} Day Streak</span>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          2. CALORIE HERO: High-End Circular Meter & Calorie Engine
          ───────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden rounded-3xl bg-[#13131a] border border-white/[0.08] p-5 sm:p-7 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Circular Precision Gauge */}
          <div className="md:col-span-6 flex flex-col items-center justify-center">
            <div className="relative w-52 h-52 sm:w-56 sm:h-56 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 200 200">
                {/* Background Ring Track */}
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  className="stroke-[#1f1f2c]"
                  strokeWidth="12"
                  fill="transparent"
                />

                {/* Workout Burn Indicator (Secondary Arc) */}
                {totalWorkoutBurned > 0 && (
                  <circle
                    cx="100"
                    cy="100"
                    r={radius}
                    stroke="#d4af37"
                    strokeWidth="12"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference - (Math.min(30, (totalWorkoutBurned / safeCalorieTarget) * 100) / 100) * circumference}
                    strokeLinecap="round"
                    fill="transparent"
                    className="opacity-40 transition-all duration-700 ease-out"
                  />
                )}

                {/* Main Progress Ring in SwasthyaFit Orange (#e05d38) */}
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  stroke={isOverBudget ? '#ef4444' : '#e05d38'}
                  strokeWidth="12"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-700 ease-out"
                />
              </svg>

              {/* Central Numerical Metric */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                <span className="text-[11px] font-semibold text-[#8c8c9e] uppercase tracking-wider mb-0.5">
                  {isOverBudget ? 'Over Target' : 'Remaining'}
                </span>
                <span
                  className={`text-4xl sm:text-5xl font-extrabold tracking-tight font-mono tabular-nums leading-none ${
                    isOverBudget ? 'text-red-400' : 'text-[#f4f4f6]'
                  }`}
                >
                  {isOverBudget
                    ? Math.abs(remainingCalories).toLocaleString()
                    : Math.max(0, remainingCalories).toLocaleString()}
                </span>
                <span className="text-xs text-[#8c8c9e] mt-1 font-medium">
                  {isOverBudget ? 'kcal exceeded' : 'kcal to eat'}
                </span>

                {/* Percentage Indicator */}
                <span className="mt-2 text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#1c1c28] border border-white/[0.06] text-[#e05d38]">
                  {caloriePercent}% of daily budget
                </span>
              </div>
            </div>
          </div>

          {/* Calorie Balance Equation & Breakdown */}
          <div className="md:col-span-6 flex flex-col justify-center space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-[#8c8c9e] uppercase tracking-wider">
                  Energy Balance
                </span>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                    isOverBudget
                      ? 'bg-red-500/10 text-red-400 border-red-500/20'
                      : caloriePercent >= 90
                      ? 'bg-[#e05d38]/10 text-[#e05d38] border-[#e05d38]/20'
                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  }`}
                >
                  {isOverBudget ? 'Over Budget' : caloriePercent >= 90 ? 'Optimal Intake' : 'Deficit Active'}
                </span>
              </div>
              <p className="text-xs text-[#8c8c9e] leading-relaxed">
                Calculated to support your {profile?.goalType === 'lose' ? 'fat loss' : profile?.goalType === 'gain' ? 'muscle building' : 'maintenance'} target pace.
              </p>
            </div>

            {/* 3 Energy Pillars */}
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              {/* Daily Target */}
              <div className="bg-[#181822] border border-white/[0.05] rounded-2xl p-3 text-center">
                <span className="text-[10px] text-[#8c8c9e] uppercase font-bold tracking-wider block">
                  Goal
                </span>
                <span className="text-base sm:text-lg font-bold text-white font-mono tabular-nums block mt-0.5">
                  {safeCalorieTarget.toLocaleString()}
                </span>
                <span className="text-[10px] text-[#8c8c9e]">kcal base</span>
              </div>

              {/* Food Consumed */}
              <div className="bg-[#181822] border border-white/[0.05] rounded-2xl p-3 text-center">
                <span className="text-[10px] text-[#8c8c9e] uppercase font-bold tracking-wider block">
                  Food
                </span>
                <span className="text-base sm:text-lg font-bold text-[#e05d38] font-mono tabular-nums block mt-0.5">
                  +{totalCaloriesConsumed.toLocaleString()}
                </span>
                <span className="text-[10px] text-[#8c8c9e]">kcal eaten</span>
              </div>

              {/* Exercise Burned */}
              <div className="bg-[#181822] border border-white/[0.05] rounded-2xl p-3 text-center">
                <span className="text-[10px] text-[#8c8c9e] uppercase font-bold tracking-wider block">
                  Burned
                </span>
                <span className="text-base sm:text-lg font-bold text-[#d4af37] font-mono tabular-nums block mt-0.5">
                  -{totalWorkoutBurned.toLocaleString()}
                </span>
                <span className="text-[10px] text-[#8c8c9e]">kcal active</span>
              </div>
            </div>

            {/* Quick Log Food CTA Inside Hero */}
            <button
              type="button"
              onClick={() => onOpenFoodLogger('breakfast')}
              className="w-full flex items-center justify-center gap-2 h-11 rounded-xl bg-[#e05d38] hover:bg-[#c74d29] text-white text-xs font-semibold shadow-md shadow-[#e05d38]/20 transition-all active:scale-[0.99] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log Meal or Drink</span>
            </button>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. MACRONUTRIENTS: Precision Target Bars
          ───────────────────────────────────────────────────────────── */}
      <section className="bg-[#13131a] border border-white/[0.07] rounded-3xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-white tracking-tight">
              Macronutrient Targets
            </h2>
            <p className="text-xs text-[#8c8c9e]">
              Calibrated for authentic Indian vegetarian & non-vegetarian staples
            </p>
          </div>
          <span className="text-xs text-[#8c8c9e] font-mono">
            Daily Budget
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Protein */}
          <div className="bg-[#181822] border border-white/[0.05] rounded-2xl p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-white">Protein</span>
              <span className="text-xs font-mono tabular-nums text-[#8c8c9e]">
                <strong className="text-white">{totalProteinConsumed}</strong> / {safeProteinTarget}g
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#20202c] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#6e9975] transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.round((totalProteinConsumed / (safeProteinTarget || 1)) * 100))}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#8c8c9e] mt-2">
              <span>{Math.round((totalProteinConsumed / (safeProteinTarget || 1)) * 100)}%</span>
              <span className="font-mono">
                {Math.max(0, Math.round(safeProteinTarget - totalProteinConsumed))}g left
              </span>
            </div>
          </div>

          {/* Carbs */}
          <div className="bg-[#181822] border border-white/[0.05] rounded-2xl p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-white">Carbs</span>
              <span className="text-xs font-mono tabular-nums text-[#8c8c9e]">
                <strong className="text-white">{totalCarbsConsumed}</strong> / {safeCarbsTarget}g
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#20202c] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#d4af37] transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.round((totalCarbsConsumed / (safeCarbsTarget || 1)) * 100))}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#8c8c9e] mt-2">
              <span>{Math.round((totalCarbsConsumed / (safeCarbsTarget || 1)) * 100)}%</span>
              <span className="font-mono">
                {Math.max(0, Math.round(safeCarbsTarget - totalCarbsConsumed))}g left
              </span>
            </div>
          </div>

          {/* Fat */}
          <div className="bg-[#181822] border border-white/[0.05] rounded-2xl p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-white">Fats & Oils</span>
              <span className="text-xs font-mono tabular-nums text-[#8c8c9e]">
                <strong className="text-white">{totalFatConsumed}</strong> / {safeFatTarget}g
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#20202c] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#e05d38] transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.round((totalFatConsumed / (safeFatTarget || 1)) * 100))}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#8c8c9e] mt-2">
              <span>{Math.round((totalFatConsumed / (safeFatTarget || 1)) * 100)}%</span>
              <span className="font-mono">
                {Math.max(0, Math.round(safeFatTarget - totalFatConsumed))}g left
              </span>
            </div>
          </div>

          {/* Fiber */}
          <div className="bg-[#181822] border border-white/[0.05] rounded-2xl p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-white">Fiber (ICMR)</span>
              <span className="text-xs font-mono tabular-nums text-[#8c8c9e]">
                <strong className="text-white">{totalFiberConsumed}</strong> / {safeFiberTarget}g
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#20202c] overflow-hidden">
              <div
                className="h-full rounded-full bg-teal-400 transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.round((totalFiberConsumed / (safeFiberTarget || 1)) * 100))}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#8c8c9e] mt-2">
              <span>{Math.round((totalFiberConsumed / (safeFiberTarget || 1)) * 100)}%</span>
              <span className="font-mono">
                {Math.max(0, Math.round(safeFiberTarget - totalFiberConsumed))}g left
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. QUICK ACTIONS: Accessible Tactile Action Strip (2x2 Grid)
          ───────────────────────────────────────────────────────────── */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* 1. Log Meal — Food database */}
        <button
          type="button"
          onClick={() => onOpenFoodLogger('breakfast')}
          className="min-h-[58px] flex items-center gap-2.5 rounded-2xl bg-[#14141c] hover:bg-[#1b1b26] border border-white/[0.07] hover:border-[#e05d38]/40 px-3 py-2.5 transition active:scale-[0.98] cursor-pointer text-left group"
        >
          <div className="w-8 h-8 rounded-xl bg-[#e05d38]/15 text-[#e05d38] flex items-center justify-center shrink-0 group-hover:bg-[#e05d38]/25 transition">
            <Utensils className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-bold text-white block leading-tight truncate">Log Meal</span>
            <span className="text-[10px] text-[#8c8c9e] block truncate mt-0.5">Food database</span>
          </div>
        </button>

        {/* 2. Steps — Daily movement */}
        <button
          type="button"
          onClick={() => setIsStepsModalOpen(true)}
          className="min-h-[58px] flex items-center gap-2.5 rounded-2xl bg-[#14141c] hover:bg-[#1b1b26] border border-white/[0.07] hover:border-[#6e9975]/40 px-3 py-2.5 transition active:scale-[0.98] cursor-pointer text-left group"
          title="Open step tracking, update steps, or change daily step goal"
          aria-label="Steps: daily movement tracking"
        >
          <div className="w-8 h-8 rounded-xl bg-[#6e9975]/15 text-[#6e9975] flex items-center justify-center shrink-0 group-hover:bg-[#6e9975]/25 transition">
            <Footprints className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1 leading-tight">
              <span className="text-xs font-bold text-white truncate">Steps</span>
              <span className="text-[10px] font-mono font-semibold text-[#6e9975] shrink-0">
                {safeStepPercent}%
              </span>
            </div>
            <div className="flex items-baseline justify-between text-[10px] text-[#8c8c9e] font-mono tabular-nums leading-tight mt-0.5">
              <span className="text-white font-semibold truncate">{safeSteps.toLocaleString()}</span>
              <span className="text-[#6e6e80] shrink-0">/ {safeStepTarget.toLocaleString()}</span>
            </div>
            {/* Compact Progress Bar */}
            <div className="h-1 w-full rounded-full bg-[#1f1f2c] overflow-hidden mt-1">
              <div
                className="h-full rounded-full bg-[#6e9975] transition-all duration-500"
                style={{ width: `${safeStepPercent}%` }}
              />
            </div>
          </div>
        </button>

        {/* 3. Weigh-In — Track weight */}
        <button
          type="button"
          onClick={onOpenWeightModal}
          className="min-h-[58px] flex items-center gap-2.5 rounded-2xl bg-[#14141c] hover:bg-[#1b1b26] border border-white/[0.07] hover:border-[#d4af37]/40 px-3 py-2.5 transition active:scale-[0.98] cursor-pointer text-left group"
        >
          <div className="w-8 h-8 rounded-xl bg-[#d4af37]/15 text-[#d4af37] flex items-center justify-center shrink-0 group-hover:bg-[#d4af37]/25 transition">
            <Scale className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-bold text-white block leading-tight truncate">Weigh-In</span>
            <span className="text-[10px] text-[#8c8c9e] block truncate mt-0.5">Track weight</span>
          </div>
        </button>

        {/* 4. +250ml — Water glass */}
        <button
          type="button"
          onClick={() => onUpdateWater(safeWaterMl + 250)}
          className="min-h-[58px] flex items-center gap-2.5 rounded-2xl bg-[#14141c] hover:bg-[#1b1b26] border border-white/[0.07] hover:border-sky-500/40 px-3 py-2.5 transition active:scale-[0.98] cursor-pointer text-left group"
        >
          <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0 group-hover:bg-sky-500/25 transition">
            <Droplets className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-bold text-white block leading-tight truncate">+250ml</span>
            <span className="text-[10px] text-[#8c8c9e] block truncate mt-0.5">Water glass</span>
          </div>
        </button>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          5. DAILY MEALS: Organized Indian Meal Timelines
          ───────────────────────────────────────────────────────────── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-sm font-bold text-white tracking-tight">
              Today's Meals
            </h2>
            <p className="text-xs text-[#8c8c9e]">
              Track every katori, roti, dal, and homemade recipe
            </p>
          </div>
          <span className="text-xs font-mono text-[#8c8c9e]">
            {meals.length} {meals.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        <div className="space-y-2.5">
          {mealCategories.map((cat) => {
            const catCalories = cat.items.reduce((sum, item) => sum + (Number(item?.calories) || 0), 0);
            const isCollapsed = Boolean(collapsedMeals[cat.type]);

            return (
              <div
                key={cat.type}
                className="bg-[#13131a] border border-white/[0.07] rounded-2xl overflow-hidden transition-all shadow-sm"
              >
                {/* Meal Header */}
                <div className="flex items-center justify-between px-4 py-3 bg-[#181822]/80 border-b border-white/[0.05]">
                  <div
                    onClick={() => toggleMealCollapse(cat.type)}
                    className="flex items-center gap-2.5 cursor-pointer flex-1"
                  >
                    <span className="text-base select-none">{cat.icon}</span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white tracking-tight">
                          {cat.label}
                        </span>
                        <span className="text-[10px] text-[#8c8c9e]">
                          ({cat.hindi})
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[#e05d38]">
                        {catCalories} kcal logged
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenFoodLogger(cat.type)}
                      className="min-h-[34px] px-3 flex items-center gap-1 rounded-xl bg-[#e05d38]/10 hover:bg-[#e05d38]/20 border border-[#e05d38]/30 text-xs font-semibold text-[#e05d38] transition active:scale-95 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Log</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleMealCollapse(cat.type)}
                      className="p-1.5 text-[#8c8c9e] hover:text-white transition rounded-lg cursor-pointer"
                      aria-label="Toggle section"
                    >
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronUp className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Meal Item Content */}
                {!isCollapsed && (
                  <div className="divide-y divide-white/[0.04]">
                    {cat.items.length === 0 ? (
                      <div className="py-3 px-4 flex items-center justify-between text-xs text-[#8c8c9e]">
                        <span className="italic">No items logged for {cat.label.toLowerCase()} yet.</span>
                        <button
                          type="button"
                          onClick={() => onOpenFoodLogger(cat.type)}
                          className="text-[#e05d38] hover:underline font-medium not-italic cursor-pointer"
                        >
                          + Log food
                        </button>
                      </div>
                    ) : (
                      cat.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between px-4 py-3 hover:bg-white/[0.02] transition"
                        >
                          <div className="flex-1 min-w-0 pr-3">
                            <div className="flex items-baseline gap-1.5 truncate">
                              <span className="text-xs font-semibold text-[#f4f4f6]">
                                {item.name}
                              </span>
                              {item.hindiName && (
                                <span className="text-[10px] text-[#8c8c9e] truncate">
                                  ({item.hindiName})
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-[#8c8c9e] font-mono mt-0.5">
                              <span>
                                {item.quantity ?? 1} {item.unit || 'serving'} ({item.grams ?? 0}g)
                              </span>
                              <span>•</span>
                              <span className="text-[#6e9975]">P: {item.protein ?? 0}g</span>
                              <span>•</span>
                              <span className="text-[#d4af37]">C: {item.carbs ?? 0}g</span>
                              <span>•</span>
                              <span className="text-[#e05d38]">F: {item.fat ?? 0}g</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-xs font-bold font-mono text-white">
                              {item.calories ?? 0} kcal
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteMealItem(item.id)}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-[#8c8c9e] hover:text-red-400 hover:bg-white/[0.05] transition cursor-pointer"
                              title="Delete food entry"
                              aria-label="Delete food entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          6. WEIGHT, BMI & BODY METRICS (Refined Compact Card)
          ───────────────────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Weight Tracker Card */}
        <div
          onClick={() => onNavigateTab('metrics')}
          className="bg-[#13131a] hover:bg-[#161622] border border-white/[0.07] hover:border-white/[0.12] rounded-2xl p-4 sm:p-5 transition cursor-pointer shadow-sm flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-xs text-[#8c8c9e]">
            <span className="font-semibold text-white">Body Weight</span>
            <Scale className="w-4 h-4 text-[#d4af37]" />
          </div>

          <div className="my-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums">
              {safeWeightKg}
            </span>
            <span className="text-xs font-semibold text-[#8c8c9e]">
              {safeWeightUnit}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs pt-2 border-t border-white/[0.05]">
            <div className="flex items-center gap-1.5 text-[#6e9975]">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Target: {safeGoalWeightKg} {safeWeightUnit}</span>
            </div>
            <span className="text-[#8c8c9e] font-mono text-[11px]">
              {weightToGoal > 0 ? `${weightToGoal} kg to goal` : 'Goal achieved'}
            </span>
          </div>
        </div>

        {/* Standard Adult BMI Classification Card */}
        <div
          onClick={() => onNavigateTab('metrics')}
          className="bg-[#13131a] hover:bg-[#161622] border border-white/[0.07] hover:border-white/[0.12] rounded-2xl p-4 sm:p-5 transition cursor-pointer shadow-sm flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-xs text-[#8c8c9e]">
            <span className="font-semibold text-white">BMI</span>
            <Info className="w-4 h-4 text-[#6e9975]" />
          </div>

          <div className="my-2 flex items-baseline gap-2.5">
            <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums">
              {bmiInfo.bmi}
            </span>
            <span
              className="text-xs font-bold px-2 py-0.5 rounded-md"
              style={{ backgroundColor: `${bmiInfo.color}15`, color: bmiInfo.color }}
            >
              {bmiInfo.category}
            </span>
          </div>

          <div className="text-[11px] text-[#8c8c9e] pt-2 border-t border-white/[0.05]">
            Healthy range for your height ({safeHeightCm} cm):{' '}
            <strong className="text-white font-mono">
              {bmiInfo.healthyWeightRangeKg.min} – {bmiInfo.healthyWeightRangeKg.max} kg
            </strong>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          7. WATER INTAKE & STEP ACTIVITY
          ───────────────────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Water Intake */}
        <div className="bg-[#13131a] border border-white/[0.07] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
                <Droplets className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white">Water Intake</h3>
                <p className="text-[11px] text-[#8c8c9e] font-mono tabular-nums">
                  {safeWaterMl.toLocaleString()} / {safeWaterTargetMl.toLocaleString()} ml ({currentGlasses}/{targetGlasses} glasses)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateWater(Math.max(0, safeWaterMl - 250))}
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-[#181822] text-[#8c8c9e] hover:text-white transition cursor-pointer font-bold"
                aria-label="Remove 250ml water"
              >
                -
              </button>
              <button
                type="button"
                onClick={() => onUpdateWater(safeWaterMl + 250)}
                className="h-7 px-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs shadow-sm transition active:scale-95 cursor-pointer"
              >
                +250ml
              </button>
            </div>
          </div>

          {/* Water Visual Bar */}
          <div className="h-2 w-full rounded-full bg-[#181822] overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-400 transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.round((safeWaterMl / (safeWaterTargetMl || 1)) * 100))}%`,
              }}
            />
          </div>
        </div>

        {/* Daily Steps */}
        <div className="bg-[#13131a] border border-white/[0.07] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div
              onClick={() => setIsStepsModalOpen(true)}
              className="flex items-center gap-2.5 cursor-pointer group flex-1"
              title="Click to open steps tracking screen"
            >
              <div className="w-8 h-8 rounded-xl bg-[#6e9975]/15 text-[#6e9975] flex items-center justify-center group-hover:bg-[#6e9975]/25 transition">
                <Footprints className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-white group-hover:text-[#6e9975] transition">Daily Steps</h3>
                  <span className="text-[10px] text-[#6e9975] font-mono font-semibold">({safeStepPercent}%)</span>
                </div>
                <p className="text-[11px] text-[#8c8c9e] font-mono tabular-nums">
                  {safeSteps.toLocaleString()} / {safeStepTarget.toLocaleString()} steps
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateSteps(safeSteps + 500)}
                className="h-7 px-2 rounded-lg bg-[#181822] border border-white/[0.05] text-[#8c8c9e] hover:text-white text-xs font-semibold transition cursor-pointer"
                title="Add 500 steps"
              >
                +500
              </button>
              <button
                type="button"
                onClick={() => onUpdateSteps(safeSteps + 1000)}
                className="h-7 px-2.5 rounded-lg bg-[#6e9975]/15 hover:bg-[#6e9975]/25 border border-[#6e9975]/30 text-[#6e9975] font-bold text-xs transition cursor-pointer"
                title="Add 1,000 steps"
              >
                +1,000
              </button>
              <button
                type="button"
                onClick={() => setIsStepsModalOpen(true)}
                className="h-7 px-2.5 rounded-lg bg-[#181822] hover:bg-[#20202c] border border-white/[0.06] text-white text-xs font-semibold transition cursor-pointer"
                title="Open steps tracking modal"
              >
                Goal
              </button>
            </div>
          </div>

          {/* Steps Visual Bar */}
          <div
            onClick={() => setIsStepsModalOpen(true)}
            className="h-2 w-full rounded-full bg-[#181822] overflow-hidden cursor-pointer"
            title="Click to open steps tracking screen"
          >
            <div
              className="h-full rounded-full bg-[#6e9975] transition-all duration-500"
              style={{
                width: `${safeStepPercent}%`,
              }}
            />
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          8. WORKOUTS: Today's Exercise Sessions
          ───────────────────────────────────────────────────────────── */}
      <section className="bg-[#13131a] border border-white/[0.07] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#e05d38]/15 text-[#e05d38] flex items-center justify-center">
              <Dumbbell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white">Workouts & Activity</h3>
              <p className="text-[11px] text-[#8c8c9e]">
                Burned: <strong className="text-white font-mono">-{totalWorkoutBurned} kcal</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenWorkoutModal}
            className="min-h-[34px] px-3 flex items-center gap-1.5 rounded-xl bg-[#e05d38]/10 hover:bg-[#e05d38]/20 border border-[#e05d38]/30 text-xs font-semibold text-[#e05d38] transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Exercise</span>
          </button>
        </div>

        {safeWorkouts.length === 0 ? (
          <div className="py-2.5 text-xs text-[#8c8c9e] italic">
            No exercises logged today. Log your workout, yoga, or morning walk to credit burned calories.
          </div>
        ) : (
          <div className="space-y-2 pt-1">
            {safeWorkouts.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between bg-[#181822] border border-white/[0.04] rounded-xl px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-white capitalize">
                    {w.type || 'Workout'}
                  </span>
                  <span className="text-[#8c8c9e] ml-2 font-mono text-[11px]">
                    {w.durationMinutes ?? 0} mins
                  </span>
                  {w.notes && (
                    <p className="text-[11px] text-[#8c8c9e] italic mt-0.5">{w.notes}</p>
                  )}
                </div>
                <span className="font-bold font-mono text-[#e05d38]">
                  -{w.caloriesBurned ?? 0} kcal
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ─────────────────────────────────────────────────────────────
          9. INDIAN WELLNESS ADVICE (Ayurvedic & Behavioral Science)
          ───────────────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-r from-[#181822] via-[#13131a] to-[#13131a] border border-white/[0.06] rounded-2xl p-4 text-xs space-y-1.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[#d4af37] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{tip.title}</span>
          </div>
          <button
            type="button"
            onClick={() => setTip(getRandomTip())}
            className="p-1 text-[#8c8c9e] hover:text-white transition cursor-pointer"
            title="Read another wellness tip"
            aria-label="Read another wellness tip"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-[#8c8c9e] leading-relaxed">
          {tip.tip}
        </p>
        <span className="block text-[10px] text-[#6e9975] font-medium pt-0.5">
          Source: {tip.source}
        </span>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          10. DEDICATED STEPS TRACKING MODAL (Manual entry & Goal editing)
          ───────────────────────────────────────────────────────────── */}
      <StepTrackingModal
        isOpen={isStepsModalOpen}
        onClose={() => setIsStepsModalOpen(false)}
        currentSteps={safeSteps}
        stepGoal={safeStepTarget}
        currentDate={currentDate}
        onUpdateSteps={onUpdateSteps}
        onUpdateStepGoal={(newGoal) => onUpdateProfile?.({ stepTarget: newGoal })}
      />
    </div>
  );
};
