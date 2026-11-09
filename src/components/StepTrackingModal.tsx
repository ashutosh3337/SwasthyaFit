import React, { useState, useEffect } from 'react';
import {
  Footprints,
  X,
  Check,
  Flame,
  Route,
  Target,
  Plus,
  Minus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { formatDisplayDate } from '../utils/nutrition';

interface StepTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSteps: number;
  stepGoal: number;
  currentDate: string;
  onUpdateSteps: (newSteps: number) => void;
  onUpdateStepGoal?: (newGoal: number) => void;
}

export const StepTrackingModal: React.FC<StepTrackingModalProps> = ({
  isOpen,
  onClose,
  currentSteps,
  stepGoal,
  currentDate,
  onUpdateSteps,
  onUpdateStepGoal,
}) => {
  const [stepsInput, setStepsInput] = useState<string>(String(currentSteps ?? 0));
  const [goalInput, setGoalInput] = useState<string>(String(stepGoal ?? 8000));
  const [stepSaveMessage, setStepSaveMessage] = useState<string | null>(null);
  const [goalSaveMessage, setGoalSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStepsInput(String(currentSteps ?? 0));
      setGoalInput(String(stepGoal ?? 8000));
      setStepSaveMessage(null);
      setGoalSaveMessage(null);
    }
  }, [isOpen, currentSteps, stepGoal]);

  if (!isOpen) return null;

  const safeSteps = Math.max(0, Number(stepsInput) || 0);
  const safeGoal = Math.max(1000, Number(goalInput) || 8000);
  const progressPercent = Math.min(100, Math.round((safeSteps / safeGoal) * 100));

  // Walking metrics estimates (Indian average stride ~0.76m, burn ~0.04 kcal/step)
  const distanceKm = ((safeSteps * 0.76) / 1000).toFixed(2);
  const caloriesBurned = Math.round(safeSteps * 0.04);

  const handleAdjustSteps = (delta: number) => {
    const nextVal = Math.max(0, safeSteps + delta);
    setStepsInput(String(nextVal));
    onUpdateSteps(nextVal);
    setStepSaveMessage(`Updated to ${nextVal.toLocaleString()} steps`);
    setTimeout(() => setStepSaveMessage(null), 2500);
  };

  const handleSetStepsDirectly = (val: number) => {
    const safeVal = Math.max(0, val);
    setStepsInput(String(safeVal));
    onUpdateSteps(safeVal);
    setStepSaveMessage(`Saved ${safeVal.toLocaleString()} steps`);
    setTimeout(() => setStepSaveMessage(null), 2500);
  };

  const handleSaveStepsForm = (e: React.FormEvent) => {
    e.preventDefault();
    const finalSteps = Math.max(0, parseInt(stepsInput, 10) || 0);
    onUpdateSteps(finalSteps);
    setStepSaveMessage(`Steps updated to ${finalSteps.toLocaleString()}`);
    setTimeout(() => setStepSaveMessage(null), 2500);
  };

  const handleSaveGoal = (targetVal: number) => {
    const finalGoal = Math.max(1000, targetVal);
    setGoalInput(String(finalGoal));
    if (onUpdateStepGoal) {
      onUpdateStepGoal(finalGoal);
    }
    setGoalSaveMessage(`Daily goal set to ${finalGoal.toLocaleString()} steps`);
    setTimeout(() => setGoalSaveMessage(null), 2500);
  };

  const handleSaveGoalForm = (e: React.FormEvent) => {
    e.preventDefault();
    const finalGoal = Math.max(1000, parseInt(goalInput, 10) || 8000);
    if (onUpdateStepGoal) {
      onUpdateStepGoal(finalGoal);
    }
    setGoalSaveMessage(`Daily goal saved: ${finalGoal.toLocaleString()}`);
    setTimeout(() => setGoalSaveMessage(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.08] bg-[#13131a] text-[#f4f4f6] shadow-2xl max-h-[90vh] flex flex-col">
        {/* Glow Ambient Effect */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-b from-[#6e9975]/15 via-[#e05d38]/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="relative border-b border-white/[0.06] p-5 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#6e9975]/15 text-[#6e9975] border border-[#6e9975]/30 flex items-center justify-center shadow-lg">
              <Footprints className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                Daily Steps & Movement
              </h2>
              <p className="text-[11px] text-[#8c8c9e]">
                {formatDisplayDate(currentDate)} • Active Movement
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-[#8c8c9e] hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Progress Card with Visual Meter */}
          <div className="bg-[#181822] border border-white/[0.06] rounded-2xl p-4 sm:p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#8c8c9e] uppercase tracking-wider">
                Progress Today
              </span>
              <span className="text-xs font-bold font-mono px-2 py-0.5 rounded-full bg-[#6e9975]/15 text-[#6e9975] border border-[#6e9975]/30">
                {progressPercent}% Complete
              </span>
            </div>

            {/* Central Numbers */}
            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-3xl sm:text-4xl font-extrabold text-white font-mono tabular-nums">
                {safeSteps.toLocaleString()}
              </span>
              <span className="text-sm font-semibold text-[#8c8c9e] font-mono">
                / {safeGoal.toLocaleString()} steps
              </span>
            </div>

            {/* Progress Bar */}
            <div className="h-2.5 w-full rounded-full bg-[#242432] overflow-hidden mb-4">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#6e9975] to-[#2dd4bf] transition-all duration-500 shadow-sm"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Walking Metrics: Distance & Calories */}
            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/[0.05]">
              <div className="bg-[#14141c] rounded-xl p-2.5 flex items-center gap-2.5">
                <Route className="w-4 h-4 text-[#2dd4bf] shrink-0" />
                <div>
                  <span className="text-[10px] text-[#8c8c9e] block leading-none">Distance</span>
                  <span className="text-xs font-bold text-white font-mono mt-0.5 block">
                    {distanceKm} km
                  </span>
                </div>
              </div>

              <div className="bg-[#14141c] rounded-xl p-2.5 flex items-center gap-2.5">
                <Flame className="w-4 h-4 text-[#e05d38] shrink-0" />
                <div>
                  <span className="text-[10px] text-[#8c8c9e] block leading-none">Walking Burn</span>
                  <span className="text-xs font-bold text-white font-mono mt-0.5 block">
                    ~{caloriesBurned} kcal
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Step Increment Buttons */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-white block">
              Quick Increment Steps
            </label>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => handleAdjustSteps(500)}
                className="h-9 rounded-xl bg-[#181822] hover:bg-[#20202c] border border-white/[0.06] text-xs font-semibold text-white transition active:scale-95 cursor-pointer flex items-center justify-center gap-1"
              >
                <Plus className="w-3 h-3 text-[#6e9975]" />
                <span>500</span>
              </button>

              <button
                type="button"
                onClick={() => handleAdjustSteps(1000)}
                className="h-9 rounded-xl bg-[#6e9975]/15 hover:bg-[#6e9975]/25 border border-[#6e9975]/30 text-xs font-bold text-[#6e9975] transition active:scale-95 cursor-pointer flex items-center justify-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>1,000</span>
              </button>

              <button
                type="button"
                onClick={() => handleAdjustSteps(2500)}
                className="h-9 rounded-xl bg-[#181822] hover:bg-[#20202c] border border-white/[0.06] text-xs font-semibold text-white transition active:scale-95 cursor-pointer flex items-center justify-center gap-1"
              >
                <Plus className="w-3 h-3 text-[#2dd4bf]" />
                <span>2,500</span>
              </button>

              <button
                type="button"
                onClick={() => handleAdjustSteps(-500)}
                className="h-9 rounded-xl bg-[#181822] hover:bg-[#20202c] border border-white/[0.06] text-xs font-semibold text-[#8c8c9e] hover:text-white transition active:scale-95 cursor-pointer flex items-center justify-center gap-1"
                title="Subtract 500 steps"
              >
                <Minus className="w-3 h-3" />
                <span>500</span>
              </button>
            </div>
          </div>

          {/* Manual Step Entry Form */}
          <form onSubmit={handleSaveStepsForm} className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="step-count-input" className="text-xs font-bold text-white block">
                Manually Enter Today&apos;s Step Count
              </label>
              {stepSaveMessage && (
                <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1 animate-in fade-in">
                  <Check className="w-3 h-3" />
                  {stepSaveMessage}
                </span>
              )}
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  id="step-count-input"
                  type="number"
                  min={0}
                  max={100000}
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  placeholder="e.g. 7500"
                  className="w-full h-11 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#6e9975] focus:ring-1 focus:ring-[#6e9975] px-3.5 text-sm font-bold font-mono text-white outline-none transition"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#8c8c9e]">
                  steps
                </span>
              </div>

              <button
                type="submit"
                className="px-4 h-11 rounded-xl bg-[#6e9975] hover:bg-[#5c8563] text-slate-950 font-bold text-xs shadow-md transition active:scale-95 cursor-pointer shrink-0"
              >
                Save
              </button>
            </div>
          </form>

          {/* Edit Daily Step Goal Section */}
          <div className="pt-4 border-t border-white/[0.06] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Target className="w-4 h-4 text-[#e05d38]" />
                <label htmlFor="step-goal-input" className="text-xs font-bold text-white block">
                  Daily Step Goal
                </label>
              </div>

              {goalSaveMessage && (
                <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1 animate-in fade-in">
                  <Check className="w-3 h-3" />
                  {goalSaveMessage}
                </span>
              )}
            </div>

            {/* Preset Goal Buttons */}
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: '6k', val: 6000, desc: 'Light' },
                { label: '8k', val: 8000, desc: 'Standard' },
                { label: '10k', val: 10000, desc: 'Active' },
                { label: '12k', val: 12000, desc: 'Intense' },
              ].map((preset) => {
                const isSelected = safeGoal === preset.val;
                return (
                  <button
                    key={preset.val}
                    type="button"
                    onClick={() => handleSaveGoal(preset.val)}
                    className={`py-2 px-1.5 rounded-xl border text-center transition cursor-pointer active:scale-95 ${
                      isSelected
                        ? 'bg-[#e05d38] border-[#e05d38] text-white shadow-md shadow-[#e05d38]/20'
                        : 'bg-[#181822] border-white/[0.06] text-[#8c8c9e] hover:text-white hover:bg-[#20202c]'
                    }`}
                  >
                    <span className="text-xs font-bold font-mono block leading-none">
                      {preset.label}
                    </span>
                    <span className="text-[9px] block opacity-75 mt-0.5">
                      {preset.desc}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom Goal Input */}
            <form onSubmit={handleSaveGoalForm} className="flex gap-2 pt-1">
              <div className="relative flex-1">
                <input
                  id="step-goal-input"
                  type="number"
                  min={1000}
                  max={50000}
                  step={500}
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  placeholder="Target steps (e.g. 10000)"
                  className="w-full h-10 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] focus:ring-1 focus:ring-[#e05d38] px-3.5 text-xs font-bold font-mono text-white outline-none transition"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-[#8c8c9e]">
                  daily target
                </span>
              </div>

              <button
                type="submit"
                className="px-3.5 h-10 rounded-xl bg-[#20202c] hover:bg-[#282838] border border-white/[0.08] text-white font-semibold text-xs transition active:scale-95 cursor-pointer shrink-0"
              >
                Update Goal
              </button>
            </form>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#181822]/80 border-t border-white/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] text-[#8c8c9e]">
            <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Persisted to Firebase Firestore</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#e05d38] hover:bg-[#c74d29] text-white font-semibold text-xs shadow-md transition active:scale-95 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
