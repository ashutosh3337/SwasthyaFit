import React, { useState } from 'react';
import { Camera, X, Upload, Star, Check, Sparkles, RefreshCw } from 'lucide-react';
import { TransformationPhoto } from '../types';
import { formatDateKey } from '../utils/nutrition';
import { uploadProgressPhotoToStorage } from '../firebase/storageService';

interface AddProgressPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSavePhoto: (photo: Omit<TransformationPhoto, 'id'>) => void;
  currentWeightKg: number;
  existingCount: number;
  userId?: string;
}

export const AddProgressPhotoModal: React.FC<AddProgressPhotoModalProps> = ({
  isOpen,
  onClose,
  onSavePhoto,
  currentWeightKg,
  existingCount,
  userId,
}) => {
  const [date, setDate] = useState(formatDateKey());
  const [weekNumber, setWeekNumber] = useState(existingCount + 1);
  const [weightKg, setWeightKg] = useState(String(currentWeightKg || 75.0));
  const [frontPhotoUrl, setFrontPhotoUrl] = useState<string>('');
  const [sidePhotoUrl, setSidePhotoUrl] = useState<string>('');
  const [backPhotoUrl, setBackPhotoUrl] = useState<string>('');
  const [isMilestone, setIsMilestone] = useState(false);
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  if (!isOpen) return null;

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setter(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploading) return;
    setIsUploading(true);

    try {
      let finalFrontUrl = frontPhotoUrl || undefined;
      let finalSideUrl = sidePhotoUrl || undefined;
      let finalBackUrl = backPhotoUrl || undefined;

      // If user is authenticated, upload photos to Firebase Storage
      if (userId) {
        if (frontPhotoUrl && frontPhotoUrl.startsWith('data:')) {
          finalFrontUrl = await uploadProgressPhotoToStorage(userId, frontPhotoUrl, 'front');
        }
        if (sidePhotoUrl && sidePhotoUrl.startsWith('data:')) {
          finalSideUrl = await uploadProgressPhotoToStorage(userId, sidePhotoUrl, 'side');
        }
        if (backPhotoUrl && backPhotoUrl.startsWith('data:')) {
          finalBackUrl = await uploadProgressPhotoToStorage(userId, backPhotoUrl, 'back');
        }
      }

      const wt = parseFloat(weightKg) || currentWeightKg;

      onSavePhoto({
        date,
        weekNumber: Number(weekNumber) || 1,
        weightKg: Math.round(wt * 10) / 10,
        frontPhotoUrl: finalFrontUrl,
        sidePhotoUrl: finalSideUrl,
        backPhotoUrl: finalBackUrl,
        isMilestone,
        milestoneTitle: isMilestone ? milestoneTitle.trim() || `Milestone Week ${weekNumber}` : undefined,
        notes: notes.trim() || undefined,
        measurements: {
          waistCm: waistCm ? parseFloat(waistCm) : undefined,
          chestCm: chestCm ? parseFloat(chestCm) : undefined,
        },
      });

      onClose();
    } catch (err) {
      console.error('Error saving progress photo check-in:', err);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative flex flex-col w-full max-w-lg max-h-[92vh] sm:max-h-[88vh] rounded-t-3xl sm:rounded-3xl border border-white/[0.08] bg-[#13131a] text-stone-100 shadow-2xl overflow-hidden pb-safe">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4 bg-[#1a1a24]/50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e05d38]/15 text-[#e05d38]">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Log Progress Check-In</h3>
              <p className="text-xs text-stone-400">Capture visual changes and body measurements</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-stone-400 hover:bg-white/[0.06] hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-3.5 py-2.5 text-xs text-white focus:border-[#e05d38] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">Week Number</label>
              <input
                type="number"
                min="1"
                required
                value={weekNumber}
                onChange={(e) => setWeekNumber(parseInt(e.target.value, 10))}
                className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-3.5 py-2.5 text-xs text-white focus:border-[#e05d38] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5">
              Weight for this check-in (kg)
            </label>
            <input
              type="number"
              step="0.1"
              required
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-4 py-2.5 text-sm font-bold text-white focus:border-[#e05d38] focus:outline-none"
            />
          </div>

          {/* Photo Upload Multi-Angle Cards */}
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-2">
              Check-In Photos (Front, Side, Back)
            </label>
            <div className="grid grid-cols-3 gap-3">
              {/* Front Photo */}
              <div className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/[0.12] bg-[#0c0c10] p-2 text-center h-36 hover:border-[#e05d38] transition overflow-hidden">
                {frontPhotoUrl ? (
                  <>
                    <img src={frontPhotoUrl} alt="Front" className="h-full w-full object-cover rounded-xl" />
                    <button
                      type="button"
                      onClick={() => setFrontPhotoUrl('')}
                      className="absolute top-1.5 right-1.5 rounded-full bg-black/80 p-1 text-stone-300 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center justify-center w-full h-full">
                    <Camera className="h-6 w-6 text-[#e05d38] mb-1.5" />
                    <span className="text-xs font-bold text-white">Front</span>
                    <span className="text-[10px] text-stone-400">Tap to upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, setFrontPhotoUrl)}
                    />
                  </label>
                )}
              </div>

              {/* Side Photo */}
              <div className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/[0.12] bg-[#0c0c10] p-2 text-center h-36 hover:border-[#e05d38] transition overflow-hidden">
                {sidePhotoUrl ? (
                  <>
                    <img src={sidePhotoUrl} alt="Side" className="h-full w-full object-cover rounded-xl" />
                    <button
                      type="button"
                      onClick={() => setSidePhotoUrl('')}
                      className="absolute top-1.5 right-1.5 rounded-full bg-black/80 p-1 text-stone-300 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center justify-center w-full h-full">
                    <Camera className="h-6 w-6 text-stone-500 mb-1.5" />
                    <span className="text-xs font-bold text-white">Side</span>
                    <span className="text-[10px] text-stone-400">Optional</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, setSidePhotoUrl)}
                    />
                  </label>
                )}
              </div>

              {/* Back Photo */}
              <div className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/[0.12] bg-[#0c0c10] p-2 text-center h-36 hover:border-[#e05d38] transition overflow-hidden">
                {backPhotoUrl ? (
                  <>
                    <img src={backPhotoUrl} alt="Back" className="h-full w-full object-cover rounded-xl" />
                    <button
                      type="button"
                      onClick={() => setBackPhotoUrl('')}
                      className="absolute top-1.5 right-1.5 rounded-full bg-black/80 p-1 text-stone-300 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center justify-center w-full h-full">
                    <Camera className="h-6 w-6 text-stone-500 mb-1.5" />
                    <span className="text-xs font-bold text-white">Back</span>
                    <span className="text-[10px] text-stone-400">Optional</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, setBackPhotoUrl)}
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Milestone Toggle */}
          <div className="rounded-2xl border border-white/[0.06] bg-[#1a1a24] p-4 space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isMilestone}
                onChange={(e) => setIsMilestone(e.target.checked)}
                className="h-4 w-4 rounded accent-[#d4af37]"
              />
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Star className="h-4 w-4 text-[#d4af37] fill-[#d4af37]" />
                Mark as Milestone Check-In
              </span>
            </label>

            {isMilestone && (
              <input
                type="text"
                placeholder="e.g. 5kg Down, 30 Days Consistent, Waist Down 2 inches"
                value={milestoneTitle}
                onChange={(e) => setMilestoneTitle(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-[#0c0c10] px-3.5 py-2 text-xs text-white focus:border-[#d4af37] focus:outline-none"
              />
            )}
          </div>

          {/* Optional Body Tape Measurements */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-stone-300 mb-1.5">
                Waist Measurement (cm)
              </label>
              <input
                type="number"
                step="0.5"
                placeholder="e.g. 84"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-3.5 py-2 text-xs text-white focus:border-[#e05d38] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-300 mb-1.5">
                Chest Measurement (cm)
              </label>
              <input
                type="number"
                step="0.5"
                placeholder="e.g. 102"
                value={chestCm}
                onChange={(e) => setChestCm(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-3.5 py-2 text-xs text-white focus:border-[#e05d38] focus:outline-none"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5">
              Personal Journal & Reflections
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How are your energy levels, clothes fitting, and training performance?"
              className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-4 py-2.5 text-xs text-white placeholder-stone-500 focus:border-[#e05d38] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isUploading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#e05d38] py-3 text-sm font-bold text-white hover:bg-[#d0532f] shadow-lg shadow-[#e05d38]/20 transition active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            {isUploading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin text-white" />
                <span>Storing in Cloud Storage...</span>
              </>
            ) : (
              <span>Save Progress Check-In</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
