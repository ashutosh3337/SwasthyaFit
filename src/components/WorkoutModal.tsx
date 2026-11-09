import React, { useState } from 'react';
import { Dumbbell, X, Flame, Clock } from 'lucide-react';
import { WorkoutLog } from '../types';
import { formatDateKey } from '../utils/nutrition';

interface WorkoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddWorkout: (workout: Omit<WorkoutLog, 'id'>) => void;
  currentDate?: string;
}

const WORKOUT_TYPES: {
  id: WorkoutLog['type'];
  label: string;
  hindiLabel: string;
  kcalPerMin: number;
  icon: string;
}[] = [
  { id: 'gym', label: 'Gym & Weight Training', hindiLabel: 'जिम / वेट ट्रेनिंग', kcalPerMin: 7.0, icon: '🏋️' },
  { id: 'yoga', label: 'Yoga & Surya Namaskar', hindiLabel: 'योग / सूर्य नमस्कार', kcalPerMin: 4.5, icon: '🧘' },
  { id: 'running', label: 'Running / Jogging', hindiLabel: 'दौड़ना / जॉगिंग', kcalPerMin: 10.5, icon: '🏃' },
  { id: 'walking', label: 'Brisk Walking (Shatapawali)', hindiLabel: 'तेज चाल / शतपावली', kcalPerMin: 4.2, icon: '🚶' },
  { id: 'hiit', label: 'HIIT / Functional Circuit', hindiLabel: 'एचआईआईटी', kcalPerMin: 11.0, icon: '⚡' },
  { id: 'cricket', label: 'Cricket / Sports Match', hindiLabel: 'क्रिकेट / खेल', kcalPerMin: 6.5, icon: '🏏' },
  { id: 'badminton', label: 'Badminton / Tennis', hindiLabel: 'बैडमिंटन', kcalPerMin: 7.5, icon: '🏸' },
  { id: 'cycling', label: 'Cycling', hindiLabel: 'साइकिलिंग', kcalPerMin: 8.0, icon: '🚴' },
  { id: 'other', label: 'Other Activity', hindiLabel: 'अन्य गतिविधि', kcalPerMin: 5.5, icon: '🔥' },
];

export const WorkoutModal: React.FC<WorkoutModalProps> = ({
  isOpen,
  onClose,
  onAddWorkout,
  currentDate,
}) => {
  const [selectedType, setSelectedType] = useState<WorkoutLog['type']>('gym');
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [customCalories, setCustomCalories] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  if (!isOpen) return null;

  const activeWorkout = WORKOUT_TYPES.find((w) => w.id === selectedType) || WORKOUT_TYPES[0];
  const autoCalories = Math.round(activeWorkout.kcalPerMin * durationMinutes);
  const finalCalories = customCalories ? parseInt(customCalories, 10) || autoCalories : autoCalories;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddWorkout({
      date: currentDate || formatDateKey(),
      type: selectedType,
      durationMinutes,
      caloriesBurned: finalCalories,
      notes: notes.trim() || undefined,
    });
    setNotes('');
    setCustomCalories('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative flex flex-col w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-white/[0.08] bg-[#13131a] text-stone-100 shadow-2xl overflow-hidden pb-safe">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4 bg-[#1a1a24]/50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e05d38]/15 text-[#e05d38]">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Log Workout</h3>
              <p className="text-xs text-stone-400">Burn calories and track your training sessions</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-stone-400 hover:bg-white/[0.06] hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Workout Type Selector */}
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-2">Activity Type</label>
            <div className="grid grid-cols-3 gap-2">
              {WORKOUT_TYPES.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedType(w.id)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition ${
                    selectedType === w.id
                      ? 'border-[#e05d38] bg-[#e05d38]/15 text-white ring-1 ring-[#e05d38]'
                      : 'border-white/[0.06] bg-[#1a1a24] text-stone-300 hover:bg-[#20202c]'
                  }`}
                >
                  <span className="text-xl mb-1">{w.icon}</span>
                  <span className="text-xs font-semibold leading-tight">{w.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Duration in Minutes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-stone-300 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-stone-400" />
                Duration
              </label>
              <span className="text-sm font-bold text-[#e05d38]">{durationMinutes} mins</span>
            </div>
            <input
              type="range"
              min="5"
              max="150"
              step="5"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10))}
              className="w-full accent-[#e05d38] cursor-pointer h-2 rounded-lg bg-[#1a1a24]"
            />
            <div className="flex justify-between text-[10px] text-stone-400 mt-1.5">
              <span>15m</span>
              <span>30m</span>
              <span>45m</span>
              <span>60m</span>
              <span>90m+</span>
            </div>
          </div>

          {/* Calories Burned Preview & Override */}
          <div className="rounded-2xl border border-white/[0.06] bg-[#0c0c10] p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e05d38]/20 text-[#e05d38]">
                <Flame className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs text-stone-400">Calories Burned</span>
                <div className="text-lg font-extrabold text-white">~{finalCalories} kcal</div>
              </div>
            </div>

            <div className="w-24">
              <input
                type="number"
                placeholder={String(autoCalories)}
                value={customCalories}
                onChange={(e) => setCustomCalories(e.target.value)}
                className="w-full rounded-lg border border-white/[0.08] bg-[#1a1a24] px-2 py-1.5 text-right text-xs font-bold text-white focus:border-[#e05d38] focus:outline-none"
                title="Override estimated calories"
              />
              <span className="text-[10px] text-stone-400 block text-right mt-0.5">Edit kcal</span>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5">Workout Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Chest & Triceps, 12 surya namaskars, brisk tempo"
              className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-4 py-2.5 text-xs text-white placeholder-stone-500 focus:border-[#e05d38] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#e05d38] py-3 text-sm font-bold text-white hover:bg-[#d0532f] shadow-lg shadow-[#e05d38]/20 transition active:scale-[0.99]"
          >
            Save Workout (+{finalCalories} kcal burned)
          </button>
        </form>
      </div>
    </div>
  );
};
