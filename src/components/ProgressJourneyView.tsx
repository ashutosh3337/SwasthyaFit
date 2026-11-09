import React, { useState } from 'react';
import {
  Camera,
  Star,
  Trash2,
  Plus,
  Sliders,
  Columns,
  Grid,
  Trophy,
  Sparkles,
  ArrowRight,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { TransformationPhoto, UserProfile } from '../types';
import { formatDisplayDate } from '../utils/nutrition';

interface ProgressJourneyViewProps {
  photos: TransformationPhoto[];
  profile: UserProfile;
  onOpenAddPhoto: () => void;
  onDeletePhoto: (id: string) => void;
}

export const ProgressJourneyView: React.FC<ProgressJourneyViewProps> = ({
  photos,
  profile,
  onOpenAddPhoto,
  onDeletePhoto,
}) => {
  const [viewMode, setViewMode] = useState<'timeline' | 'slider' | 'sideBySide'>('timeline');
  const [sliderPosition, setSliderPosition] = useState<number>(50); // 0 to 100%

  // Side-by-side selection
  const [leftPhotoId, setLeftPhotoId] = useState<string>(photos[0]?.id || '');
  const [rightPhotoId, setRightPhotoId] = useState<string>(
    photos[photos.length - 1]?.id || photos[0]?.id || ''
  );

  const sortedPhotos = [...photos].sort((a, b) => a.date.localeCompare(b.date));
  const earliestPhoto = sortedPhotos[0];
  const latestPhoto = sortedPhotos[sortedPhotos.length - 1];

  const weightChange =
    earliestPhoto && latestPhoto
      ? Math.round((latestPhoto.weightKg - earliestPhoto.weightKg) * 10) / 10
      : 0;

  const leftSelected = photos.find((p) => p.id === leftPhotoId) || earliestPhoto;
  const rightSelected = photos.find((p) => p.id === rightPhotoId) || latestPhoto;

  return (
    <div className="space-y-6 pb-32 max-w-3xl mx-auto">
      {/* Transformation Overview Header Card */}
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#13131a] p-6 shadow-2xl">
        <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-bl from-[#e05d38]/10 via-[#d4af37]/5 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e05d38]/10 border border-[#e05d38]/20 text-[11px] font-bold uppercase tracking-wider text-[#e05d38] mb-2">
              <Trophy className="h-3.5 w-3.5" />
              <span>Transformation Journey</span>
            </div>
            <h2 className="text-2xl font-black text-white tracking-tight">Your Visual Progress</h2>
            <p className="text-xs text-stone-400 mt-1">
              Consistent weekly photos capture muscle definition that scales cannot reflect
            </p>
          </div>

          <button
            onClick={onOpenAddPhoto}
            className="self-start sm:self-auto flex items-center gap-2 rounded-2xl bg-[#e05d38] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#d0532f] shadow-lg shadow-[#e05d38]/20 transition active:scale-95"
          >
            <Camera className="h-4 w-4" />
            <span>Add Check-In</span>
          </button>
        </div>

        {/* Milestone Stats Banner */}
        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-5 text-center">
          <div className="rounded-2xl bg-[#1a1a24] border border-white/[0.04] p-3">
            <span className="text-[10px] text-stone-400 uppercase font-bold tracking-wider">Start Weight</span>
            <div className="text-lg font-black text-white mt-0.5">
              {earliestPhoto ? `${earliestPhoto.weightKg} kg` : '--'}
            </div>
          </div>

          <div className="rounded-2xl bg-[#1a1a24] border border-white/[0.04] p-3">
            <span className="text-[10px] text-stone-400 uppercase font-bold tracking-wider">Current Weight</span>
            <div className="text-lg font-black text-[#e05d38] mt-0.5">
              {latestPhoto ? `${latestPhoto.weightKg} kg` : `${profile?.weightKg ?? 70} kg`}
            </div>
          </div>

          <div className="rounded-2xl bg-[#1a1a24] border border-white/[0.04] p-3">
            <span className="text-[10px] text-stone-400 uppercase font-bold tracking-wider">Total Change</span>
            <div
              className={`text-lg font-black mt-0.5 flex items-center justify-center gap-1 ${
                weightChange < 0
                  ? 'text-[#6e9975]'
                  : weightChange > 0
                  ? 'text-[#d4af37]'
                  : 'text-stone-300'
              }`}
            >
              {weightChange < 0 ? (
                <>
                  <TrendingDown className="h-4 w-4" />
                  <span>{weightChange} kg</span>
                </>
              ) : weightChange > 0 ? (
                <>
                  <TrendingUp className="h-4 w-4" />
                  <span>+{weightChange} kg</span>
                </>
              ) : (
                '0.0 kg'
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mode Switcher: Timeline | Before/Current Slider | Side-by-Side */}
      <div className="flex rounded-2xl bg-[#13131a] border border-white/[0.06] p-1.5 shadow-md">
        <button
          onClick={() => setViewMode('timeline')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition ${
            viewMode === 'timeline'
              ? 'bg-[#e05d38] text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          <Grid className="h-3.5 w-3.5" />
          <span>Timeline Cards</span>
        </button>

        <button
          onClick={() => setViewMode('slider')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition ${
            viewMode === 'slider'
              ? 'bg-[#e05d38] text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          <span>Before ↔ Current</span>
        </button>

        <button
          onClick={() => setViewMode('sideBySide')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition ${
            viewMode === 'sideBySide'
              ? 'bg-[#e05d38] text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          <Columns className="h-3.5 w-3.5" />
          <span>Side-by-Side</span>
        </button>
      </div>

      {/* VIEW 1: TIMELINE CARDS */}
      {viewMode === 'timeline' && (
        <div className="space-y-4">
          {sortedPhotos.length === 0 ? (
            <div className="rounded-3xl border border-white/[0.06] bg-[#13131a] p-10 text-center shadow-lg">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e05d38]/10 text-[#e05d38] mb-4">
                <Camera className="h-7 w-7" />
              </div>
              <h3 className="text-base font-bold text-white">No Progress Photos Logged Yet</h3>
              <p className="text-xs text-stone-400 max-w-sm mx-auto mt-1 mb-5">
                Take front, side, and back photos every week to visually witness your body composition changes!
              </p>
              <button
                onClick={onOpenAddPhoto}
                className="inline-flex items-center gap-2 rounded-xl bg-[#e05d38] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#d0532f] transition shadow-md shadow-[#e05d38]/20"
              >
                <Plus className="h-4 w-4" />
                Add Your First Photo
              </button>
            </div>
          ) : (
            sortedPhotos.map((item, idx) => (
              <div
                key={item.id}
                className={`rounded-3xl border p-5 shadow-xl transition ${
                  item.isMilestone
                    ? 'border-[#d4af37]/30 bg-gradient-to-b from-[#13131a] to-[#1f1a14]'
                    : 'border-white/[0.06] bg-[#13131a]'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-white tracking-tight">Week {item.weekNumber}</span>
                      {item.isMilestone && (
                        <span className="flex items-center gap-1 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/30 px-2.5 py-0.5 text-[11px] font-bold text-[#d4af37]">
                          <Star className="h-3 w-3 fill-[#d4af37] text-[#d4af37]" />
                          {item.milestoneTitle || 'Milestone'}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-stone-400 font-medium">
                      <span>{formatDisplayDate(item.date)}</span>
                      <span>•</span>
                      <span className="font-bold text-white">{item.weightKg} kg</span>
                      {idx > 0 && (
                        <span className="text-[#6e9975] font-mono text-[11px]">
                          ({Math.round((item.weightKg - sortedPhotos[idx - 1].weightKg) * 10) / 10} kg)
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => onDeletePhoto(item.id)}
                    className="p-2 text-stone-500 hover:text-rose-400 hover:bg-white/[0.04] rounded-xl transition"
                    title="Delete progress entry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Photos Grid */}
                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  {/* Front */}
                  <div className="aspect-[3/4] rounded-2xl bg-[#0c0c10] overflow-hidden border border-white/[0.06] flex items-center justify-center relative shadow-inner">
                    {item.frontPhotoUrl ? (
                      <img src={item.frontPhotoUrl} alt="Front" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-[10px] text-stone-600 font-medium">No Front</span>
                    )}
                    <span className="absolute bottom-2 left-2 rounded-md bg-black/70 backdrop-blur-xs px-2 py-0.5 text-[9px] font-bold text-white uppercase tracking-wider">
                      Front
                    </span>
                  </div>

                  {/* Side */}
                  <div className="aspect-[3/4] rounded-2xl bg-[#0c0c10] overflow-hidden border border-white/[0.06] flex items-center justify-center relative shadow-inner">
                    {item.sidePhotoUrl ? (
                      <img src={item.sidePhotoUrl} alt="Side" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-[10px] text-stone-600 font-medium">No Side</span>
                    )}
                    <span className="absolute bottom-2 left-2 rounded-md bg-black/70 backdrop-blur-xs px-2 py-0.5 text-[9px] font-bold text-white uppercase tracking-wider">
                      Side
                    </span>
                  </div>

                  {/* Back */}
                  <div className="aspect-[3/4] rounded-2xl bg-[#0c0c10] overflow-hidden border border-white/[0.06] flex items-center justify-center relative shadow-inner">
                    {item.backPhotoUrl ? (
                      <img src={item.backPhotoUrl} alt="Back" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-[10px] text-stone-600 font-medium">No Back</span>
                    )}
                    <span className="absolute bottom-2 left-2 rounded-md bg-black/70 backdrop-blur-xs px-2 py-0.5 text-[9px] font-bold text-white uppercase tracking-wider">
                      Back
                    </span>
                  </div>
                </div>

                {/* Body Measurements & Notes */}
                {(item.measurements?.waistCm || item.notes) && (
                  <div className="mt-3.5 space-y-1.5 border-t border-white/[0.06] pt-3 text-xs">
                    {item.measurements?.waistCm && (
                      <div className="flex items-center gap-3 text-stone-300">
                        <span className="font-semibold text-[#d4af37]">Waist:</span>
                        <span>{item.measurements.waistCm} cm</span>
                        {item.measurements.chestCm && (
                          <>
                            <span className="text-stone-600">•</span>
                            <span className="font-semibold text-[#d4af37]">Chest:</span>
                            <span>{item.measurements.chestCm} cm</span>
                          </>
                        )}
                      </div>
                    )}
                    {item.notes && <p className="text-stone-400 italic">"{item.notes}"</p>}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* VIEW 2: BEFORE ↔ CURRENT INTERACTIVE SLIDER */}
      {viewMode === 'slider' && (
        <div className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-6 shadow-2xl space-y-5">
          <div>
            <h3 className="text-base font-bold text-white">Before ↔ Current Split Slider</h3>
            <p className="text-xs text-stone-400 mt-0.5">
              Drag the divider handle horizontally to compare physique changes against Day 1
            </p>
          </div>

          {earliestPhoto && latestPhoto ? (
            <div className="space-y-5">
              <div className="relative aspect-[3/4] max-w-sm mx-auto overflow-hidden rounded-3xl border border-white/[0.12] bg-[#0c0c10] select-none shadow-2xl">
                {/* Background (After / Current) */}
                <img
                  src={latestPhoto.frontPhotoUrl || latestPhoto.sidePhotoUrl}
                  alt="Current"
                  className="absolute inset-0 h-full w-full object-cover"
                />

                {/* Foreground (Before / Day 1) clipped to sliderPosition */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: `${sliderPosition}%` }}
                >
                  <img
                    src={earliestPhoto.frontPhotoUrl || earliestPhoto.sidePhotoUrl}
                    alt="Before"
                    className="absolute inset-0 h-full w-full object-cover max-w-none"
                    style={{ width: '100%', height: '100%' }}
                  />
                  <div className="absolute top-3 left-3 rounded-lg bg-black/80 backdrop-blur-xs px-2.5 py-1 text-[11px] font-bold text-white border border-white/10">
                    Day 1 ({earliestPhoto.weightKg} kg)
                  </div>
                </div>

                <div className="absolute top-3 right-3 rounded-lg bg-[#6e9975]/90 backdrop-blur-xs px-2.5 py-1 text-[11px] font-bold text-white border border-white/10">
                  Current ({latestPhoto.weightKg} kg)
                </div>

                {/* Divider Line */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white shadow-xl pointer-events-none"
                  style={{ left: `${sliderPosition}%` }}
                >
                  <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#13131a] font-black text-xs shadow-2xl border border-stone-300">
                    ⇄
                  </div>
                </div>
              </div>

              {/* Slider Input Range */}
              <div className="max-w-sm mx-auto">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sliderPosition}
                  onChange={(e) => setSliderPosition(Number(e.target.value))}
                  className="w-full accent-[#e05d38] cursor-ew-resize h-2 rounded-lg bg-[#1a1a24]"
                />
                <div className="flex justify-between text-[11px] font-semibold text-stone-400 mt-2">
                  <span>← Day 1 Baseline</span>
                  <span className="text-[#e05d38]">Drag to compare</span>
                  <span>Week {latestPhoto.weekNumber} Current →</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#1a1a24] p-8 text-center text-xs text-stone-400">
              You need at least 2 check-in photos logged to use the Before ↔ Current comparison slider.
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: SIDE-BY-SIDE COMPARATOR */}
      {viewMode === 'sideBySide' && (
        <div className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-6 shadow-2xl space-y-5">
          <div>
            <h3 className="text-base font-bold text-white">Side-by-Side Comparator</h3>
            <p className="text-xs text-stone-400 mt-0.5">Select two specific weeks to inspect changes side-by-side</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Left Selection */}
            <div>
              <label className="block text-[11px] font-semibold text-stone-300 mb-1.5">Left Check-In</label>
              <select
                value={leftPhotoId}
                onChange={(e) => setLeftPhotoId(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-3 py-2 text-xs text-white focus:border-[#e05d38] focus:outline-none"
              >
                {photos.map((p) => (
                  <option key={p.id} value={p.id}>
                    Week {p.weekNumber} ({p.weightKg} kg) - {p.date}
                  </option>
                ))}
              </select>
            </div>

            {/* Right Selection */}
            <div>
              <label className="block text-[11px] font-semibold text-stone-300 mb-1.5">Right Check-In</label>
              <select
                value={rightPhotoId}
                onChange={(e) => setRightPhotoId(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-3 py-2 text-xs text-white focus:border-[#e05d38] focus:outline-none"
              >
                {photos.map((p) => (
                  <option key={p.id} value={p.id}>
                    Week {p.weekNumber} ({p.weightKg} kg) - {p.date}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {leftSelected && rightSelected ? (
            <div className="grid grid-cols-2 gap-3">
              {/* Left Card */}
              <div className="rounded-2xl border border-white/[0.06] bg-[#0c0c10] p-2.5 space-y-2">
                <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#1a1a24]">
                  <img
                    src={leftSelected.frontPhotoUrl || leftSelected.sidePhotoUrl}
                    alt="Left photo"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="text-center pt-1">
                  <div className="text-xs font-bold text-white">Week {leftSelected.weekNumber}</div>
                  <div className="text-sm font-black text-[#d4af37] mt-0.5">{leftSelected.weightKg} kg</div>
                  <div className="text-[10px] text-stone-400">{leftSelected.date}</div>
                </div>
              </div>

              {/* Right Card */}
              <div className="rounded-2xl border border-white/[0.06] bg-[#0c0c10] p-2.5 space-y-2">
                <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#1a1a24]">
                  <img
                    src={rightSelected.frontPhotoUrl || rightSelected.sidePhotoUrl}
                    alt="Right photo"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="text-center pt-1">
                  <div className="text-xs font-bold text-white">Week {rightSelected.weekNumber}</div>
                  <div className="text-sm font-black text-[#6e9975] mt-0.5">{rightSelected.weightKg} kg</div>
                  <div className="text-[10px] text-stone-400">{rightSelected.date}</div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
