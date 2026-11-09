import React, { useState } from 'react';
import { Scale, X, Check, Calendar } from 'lucide-react';
import { formatDateKey, kgToLbs, lbsToKg } from '../utils/nutrition';

interface LogWeightModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveWeight: (weightKg: number, dateStr?: string, notes?: string) => void;
  currentWeightKg: number;
  initialDate?: string;
}

export const LogWeightModal: React.FC<LogWeightModalProps> = ({
  isOpen,
  onClose,
  onSaveWeight,
  currentWeightKg,
  initialDate,
}) => {
  const [unit, setUnit] = useState<'kg' | 'lbs'>('kg');
  const [weightValue, setWeightValue] = useState<string>(String(currentWeightKg || 75.0));
  const [date, setDate] = useState<string>(initialDate || formatDateKey());
  const [notes, setNotes] = useState<string>('');

  if (!isOpen) return null;

  const handleUnitToggle = (newUnit: 'kg' | 'lbs') => {
    if (newUnit === unit) return;
    const currentNum = parseFloat(weightValue) || 0;
    if (newUnit === 'lbs') {
      setWeightValue(String(kgToLbs(currentNum)));
    } else {
      setWeightValue(String(lbsToKg(currentNum)));
    }
    setUnit(newUnit);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(weightValue);
    if (!val || val <= 0) return;

    const finalWeightKg = unit === 'lbs' ? lbsToKg(val) : val;
    onSaveWeight(finalWeightKg, date, notes.trim() || undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative flex flex-col w-full max-w-sm rounded-t-3xl sm:rounded-3xl border border-white/[0.08] bg-[#13131a] text-stone-100 shadow-2xl overflow-hidden pb-safe">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4 bg-[#1a1a24]/50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e05d38]/15 text-[#e05d38]">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Log Today's Weight</h3>
              <p className="text-xs text-stone-400">Consistent weigh-ins give accurate trends</p>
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
          {/* Unit Toggle */}
          <div className="flex justify-center">
            <div className="inline-flex rounded-xl bg-[#1a1a24] p-1 border border-white/[0.06]">
              <button
                type="button"
                onClick={() => handleUnitToggle('kg')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                  unit === 'kg' ? 'bg-[#e05d38] text-white shadow-md' : 'text-stone-400 hover:text-white'
                }`}
              >
                Kilograms (kg)
              </button>
              <button
                type="button"
                onClick={() => handleUnitToggle('lbs')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                  unit === 'lbs' ? 'bg-[#e05d38] text-white shadow-md' : 'text-stone-400 hover:text-white'
                }`}
              >
                Pounds (lbs)
              </button>
            </div>
          </div>

          {/* Large Weight Input with stepper */}
          <div className="flex items-center justify-center gap-4 py-2">
            <button
              type="button"
              onClick={() => {
                const cur = parseFloat(weightValue) || 70;
                setWeightValue((Math.max(20, cur - 0.1)).toFixed(1));
              }}
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1a1a24] border border-white/[0.06] text-xl font-bold text-stone-200 hover:bg-[#222230] transition active:scale-95"
            >
              -
            </button>
            <div className="relative text-center">
              <input
                type="number"
                step="0.1"
                min="20"
                max="300"
                required
                value={weightValue}
                onChange={(e) => setWeightValue(e.target.value)}
                className="w-36 text-center text-4xl font-black text-white bg-transparent border-b-2 border-[#e05d38] focus:outline-none py-1"
              />
              <span className="block text-center text-xs font-semibold text-[#e05d38] mt-1 uppercase tracking-wider">
                {unit}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                const cur = parseFloat(weightValue) || 70;
                setWeightValue((cur + 0.1).toFixed(1));
              }}
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1a1a24] border border-white/[0.06] text-xl font-bold text-stone-200 hover:bg-[#222230] transition active:scale-95"
            >
              +
            </button>
          </div>

          {/* Date Picker */}
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-stone-400" />
              Weigh-in Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-3.5 py-2.5 text-xs text-white focus:border-[#e05d38] focus:outline-none"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5">Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Morning fasting weigh-in"
              className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-4 py-2.5 text-xs text-white placeholder-stone-500 focus:border-[#e05d38] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#e05d38] py-3 text-sm font-bold text-white hover:bg-[#d0532f] shadow-lg shadow-[#e05d38]/20 transition active:scale-[0.99]"
          >
            Save Weight Entry
          </button>
        </form>
      </div>
    </div>
  );
};
