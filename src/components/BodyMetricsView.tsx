import React, { useState, useMemo } from 'react';
import {
  Scale,
  Plus,
  Trash2,
  Calendar,
  Info,
  TrendingDown,
  TrendingUp,
  Activity,
  Award,
  Sparkles,
} from 'lucide-react';
import { UserProfile, WeightEntry } from '../types';
import {
  calculateBMI,
  cmToFeetInches,
  feetInchesToCm,
  formatDisplayDate,
  kgToLbs,
  lbsToKg,
} from '../utils/nutrition';

interface BodyMetricsViewProps {
  profile: UserProfile;
  weightHistory: WeightEntry[];
  onOpenWeightModal: () => void;
  onDeleteWeight: (id: string) => void;
  onUpdateProfile: (partial: Partial<UserProfile>) => void;
}

export const BodyMetricsView: React.FC<BodyMetricsViewProps> = ({
  profile,
  weightHistory,
  onOpenWeightModal,
  onDeleteWeight,
  onUpdateProfile,
}) => {
  const [timeframe, setTimeframe] = useState<'30' | '90' | 'all'>('30');
  const [hoveredPoint, setHoveredPoint] = useState<WeightEntry | null>(null);

  // Height edit state
  const [heightMode, setHeightMode] = useState<'cm' | 'ft_in'>(profile.heightUnit || 'cm');
  const [heightCmInput, setHeightCmInput] = useState<number>(profile.heightCm);
  const ftIn = useMemo(() => cmToFeetInches(profile.heightCm), [profile.heightCm]);
  const [feetInput, setFeetInput] = useState<number>(ftIn.feet);
  const [inchesInput, setInchesInput] = useState<number>(ftIn.inches);

  // Goal weight edit
  const [goalInput, setGoalInput] = useState<number>(profile.goalWeightKg);

  const isLbs = profile.weightUnit === 'lbs';

  // Sort weight history ascending
  const sortedEntries = useMemo(
    () => [...weightHistory].sort((a, b) => a.date.localeCompare(b.date)),
    [weightHistory]
  );

  // Filtered by timeframe
  const filteredEntries = useMemo(() => {
    if (timeframe === 'all' || sortedEntries.length <= 1) return sortedEntries;
    const days = parseInt(timeframe, 10);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffStr = cutoff.toISOString().split('T')[0];
    const filtered = sortedEntries.filter((e) => e.date >= cutoffStr);
    return filtered.length > 0 ? filtered : sortedEntries.slice(-10);
  }, [sortedEntries, timeframe]);

  // Current, Start, and Change
  const currentWeight = Number(profile?.weightKg) || 70;
  const startWeight = sortedEntries[0]?.weightKg ?? currentWeight;
  const totalChange = Math.round((currentWeight - startWeight) * 10) / 10;
  const goalWeight = Number(profile?.goalWeightKg) || 68;
  const toGoal = Math.round((currentWeight - goalWeight) * 10) / 10;

  // BMI calculation
  const bmiData = calculateBMI(currentWeight, Number(profile?.heightCm) || 170);

  // Unit toggle handler
  const handleToggleWeightUnit = (unit: 'kg' | 'lbs') => {
    onUpdateProfile({ weightUnit: unit });
  };

  // Height update handler
  const handleSaveHeight = () => {
    let finalCm = heightCmInput;
    if (heightMode === 'ft_in') {
      finalCm = feetInchesToCm(feetInput, inchesInput);
    }
    onUpdateProfile({ heightCm: finalCm, heightUnit: heightMode });
  };

  // Goal weight update handler
  const handleSaveGoal = () => {
    if (goalInput > 30 && goalInput < 250) {
      onUpdateProfile({ goalWeightKg: goalInput });
    }
  };

  // SVG Chart Dimensions & Math
  const chartWidth = 600;
  const chartHeight = 220;
  const padding = { top: 25, right: 35, bottom: 40, left: 45 };

  const { points, goalY, minWeight, maxWeight } = useMemo(() => {
    if (filteredEntries.length === 0) {
      return { points: [], goalY: 100, minWeight: 50, maxWeight: 100 };
    }

    const weights = filteredEntries.map((e) => (isLbs ? kgToLbs(e.weightKg) : e.weightKg));
    weights.push(isLbs ? kgToLbs(goalWeight) : goalWeight);

    const min = Math.floor(Math.min(...weights) - 1);
    const max = Math.ceil(Math.max(...weights) + 1);

    const innerWidth = chartWidth - padding.left - padding.right;
    const innerHeight = chartHeight - padding.top - padding.bottom;

    const calcY = (val: number) => {
      const norm = (val - min) / (max - min || 1);
      return padding.top + innerHeight - norm * innerHeight;
    };

    const pts = filteredEntries.map((e, idx) => {
      const x =
        filteredEntries.length === 1
          ? padding.left + innerWidth / 2
          : padding.left + (idx / (filteredEntries.length - 1)) * innerWidth;
      const w = isLbs ? kgToLbs(e.weightKg) : e.weightKg;
      const y = calcY(w);
      return { x, y, entry: e, weight: w };
    });

    const gY = calcY(isLbs ? kgToLbs(goalWeight) : goalWeight);

    return { points: pts, goalY: gY, minWeight: min, maxWeight: max };
  }, [filteredEntries, isLbs, goalWeight]);

  const svgPath = useMemo(() => {
    if (points.length < 2) return '';
    return points.reduce((path, pt, idx) => {
      return idx === 0 ? `M ${pt.x} ${pt.y}` : `${path} L ${pt.x} ${pt.y}`;
    }, '');
  }, [points]);

  const svgArea = useMemo(() => {
    if (points.length < 2) return '';
    const bottomY = chartHeight - padding.bottom;
    const firstX = points[0].x;
    const lastX = points[points.length - 1].x;
    return `${svgPath} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  }, [svgPath, points]);

  return (
    <div className="space-y-6 pb-32 max-w-3xl mx-auto">
      {/* Top Header Card */}
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#13131a] p-6 shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-[#e05d38]/10 via-[#6e9975]/5 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6e9975]/10 border border-[#6e9975]/20 text-[11px] font-bold uppercase tracking-wider text-[#6e9975] mb-2">
              <Scale className="h-3.5 w-3.5" />
              <span>Body Metrics & Composition</span>
            </div>
            <h2 className="text-2xl font-black text-white tracking-tight">Weight & BMI Tracker</h2>
            <p className="text-xs text-stone-400 mt-1">
              Calibrated with Indian ICMR body composition and visceral adiposity standards
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Unit Switcher */}
            <div className="inline-flex rounded-xl bg-[#1a1a24] p-1 border border-white/[0.06]">
              <button
                onClick={() => handleToggleWeightUnit('kg')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  !isLbs ? 'bg-[#e05d38] text-white shadow-md' : 'text-stone-400 hover:text-white'
                }`}
              >
                kg
              </button>
              <button
                onClick={() => handleToggleWeightUnit('lbs')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  isLbs ? 'bg-[#e05d38] text-white shadow-md' : 'text-stone-400 hover:text-white'
                }`}
              >
                lbs
              </button>
            </div>

            <button
              onClick={onOpenWeightModal}
              className="flex items-center gap-1.5 rounded-xl bg-[#e05d38] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#d0532f] shadow-lg shadow-[#e05d38]/20 transition active:scale-95"
            >
              <Plus className="h-4 w-4" />
              <span>Log Weight</span>
            </button>
          </div>
        </div>

        {/* 4 Stats Cards */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center border-t border-white/[0.06] pt-5">
          <div className="rounded-2xl bg-[#1a1a24] border border-white/[0.04] p-3.5">
            <span className="text-[10px] text-stone-400 uppercase font-bold tracking-wider">Current</span>
            <div className="text-xl font-black text-white mt-0.5">
              {isLbs ? kgToLbs(currentWeight) : currentWeight}
              <span className="text-xs text-stone-400 font-normal ml-0.5">
                {profile.weightUnit}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#1a1a24] border border-white/[0.04] p-3.5">
            <span className="text-[10px] text-stone-400 uppercase font-bold tracking-wider">Goal</span>
            <div className="text-xl font-black text-[#d4af37] mt-0.5">
              {isLbs ? kgToLbs(profile.goalWeightKg) : profile.goalWeightKg}
              <span className="text-xs text-stone-400 font-normal ml-0.5">
                {profile.weightUnit}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#1a1a24] border border-white/[0.04] p-3.5">
            <span className="text-[10px] text-stone-400 uppercase font-bold tracking-wider">Total Progress</span>
            <div
              className={`text-xl font-black mt-0.5 ${
                totalChange < 0
                  ? 'text-[#6e9975]'
                  : totalChange > 0
                  ? 'text-[#e05d38]'
                  : 'text-stone-300'
              }`}
            >
              {totalChange < 0 ? `${totalChange}` : `+${totalChange}`}
              <span className="text-xs font-normal ml-0.5">kg</span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#1a1a24] border border-white/[0.04] p-3.5">
            <span className="text-[10px] text-stone-400 uppercase font-bold tracking-wider">To Target</span>
            <div className="text-xl font-black text-white mt-0.5">
              {Math.abs(toGoal)}
              <span className="text-xs text-stone-400 font-normal ml-0.5">kg to go</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Weight Trend Graph */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#e05d38]" />
              Weight Progression Trend
            </h3>
            <p className="text-xs text-stone-400 mt-0.5">
              {filteredEntries.length} recordings over selected timeframe
            </p>
          </div>

          {/* Timeframe selector */}
          <div className="flex rounded-xl bg-[#1a1a24] border border-white/[0.06] p-1 text-xs font-semibold">
            {(['30', '90', 'all'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTimeframe(t)}
                className={`px-3 py-1 rounded-lg transition ${
                  timeframe === t
                    ? 'bg-[#e05d38] text-white font-bold shadow-md'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                {t === 'all' ? 'All' : `${t}D`}
              </button>
            ))}
          </div>
        </div>

        {/* SVG Line Graph */}
        <div className="relative w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-56 select-none"
          >
            <defs>
              <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e05d38" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#e05d38" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid horizontal lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((r, i) => {
              const y = padding.top + r * (chartHeight - padding.top - padding.bottom);
              const val = Math.round(maxWeight - r * (maxWeight - minWeight));
              return (
                <g key={i}>
                  <line
                    x1={padding.left}
                    y1={y}
                    x2={chartWidth - padding.right}
                    y2={y}
                    stroke="#22222f"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padding.left - 10}
                    y={y + 4}
                    fill="#66667e"
                    fontSize="10"
                    textAnchor="end"
                    fontFamily="monospace"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Goal Line */}
            <line
              x1={padding.left}
              y1={goalY}
              x2={chartWidth - padding.right}
              y2={goalY}
              stroke="#6e9975"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <text
              x={chartWidth - padding.right}
              y={goalY - 6}
              fill="#6e9975"
              fontSize="10"
              fontWeight="bold"
              textAnchor="end"
            >
              Goal: {isLbs ? kgToLbs(profile.goalWeightKg) : profile.goalWeightKg} {profile.weightUnit}
            </text>

            {/* Area Fill */}
            {svgArea && <path d={svgArea} fill="url(#weightAreaGrad)" />}

            {/* Main Path */}
            {svgPath && (
              <path
                d={svgPath}
                fill="none"
                stroke="#e05d38"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Data Circles */}
            {points.map((pt, i) => (
              <g key={i}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={hoveredPoint?.id === pt.entry.id ? '6' : '4'}
                  fill="#e05d38"
                  stroke="#ffffff"
                  strokeWidth="2"
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoveredPoint(pt.entry)}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
              </g>
            ))}
          </svg>

          {/* Hovered Tooltip indicator */}
          {hoveredPoint && (
            <div className="rounded-xl border border-white/[0.08] bg-[#1a1a24] p-2.5 text-center text-xs text-white shadow-2xl mt-2">
              <span className="font-bold text-[#e05d38]">
                {isLbs ? kgToLbs(hoveredPoint.weightKg) : hoveredPoint.weightKg} {profile.weightUnit}
              </span>{' '}
              on <span className="text-stone-400">{hoveredPoint.date}</span>
              {hoveredPoint.notes && (
                <span className="block text-[11px] text-stone-400 mt-0.5">"{hoveredPoint.notes}"</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Standard BMI & Body Composition Card */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#6e9975]/10 text-[#6e9975]">
              <Info className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">BMI & Body Composition</h3>
              <p className="text-xs text-stone-400">Standard WHO adult classifications (18.5 – 24.9 Normal)</p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-2xl font-black text-white">{bmiData.bmi}</span>
            <span
              className="ml-2 rounded-lg px-2.5 py-1 text-xs font-bold"
              style={{ backgroundColor: `${bmiData.color}25`, color: bmiData.color }}
            >
              {bmiData.category}
            </span>
          </div>
        </div>

        {/* Visual BMI Spectrum Bar */}
        <div>
          <div className="flex h-3 w-full rounded-full overflow-hidden">
            <div className="w-[18.5%] bg-sky-400" title="Underweight (<18.5)" />
            <div className="w-[32%] bg-[#6e9975]" title="Normal WHO (18.5 - 24.9)" />
            <div className="w-[25%] bg-[#d4af37]" title="Overweight (25 - 29.9)" />
            <div className="w-[24.5%] bg-[#e05d38]" title="Obese (>=30)" />
          </div>
          <div className="flex justify-between text-[10px] text-stone-400 font-mono mt-1.5">
            <span>&lt; 18.5 (Underweight)</span>
            <span className="text-[#6e9975] font-bold">18.5 – 24.9 (Normal)</span>
            <span>25.0 – 29.9 (Overweight)</span>
            <span>≥ 30.0 (Obese)</span>
          </div>
        </div>

        {/* Global WHO & Regional Guidance Explainer */}
        <div className="rounded-2xl bg-[#0c0c10] border border-white/[0.06] p-4 text-xs text-stone-300 space-y-2 leading-relaxed">
          <p>
            <strong className="text-white">Standard Adult BMI:</strong> Calculated as weight in kilograms divided by height in meters squared (kg/m²). Standard healthy range is <strong className="text-[#6e9975]">18.5 to 24.9</strong>.
          </p>
          <p className="text-[11px] text-stone-400">
            For your height of {profile.heightCm} cm, the standard healthy weight range is{' '}
            <strong className="text-white">
              {bmiData.healthyWeightRangeKg.min} kg – {bmiData.healthyWeightRangeKg.max} kg
            </strong>
            .
          </p>
          <div className="pt-2 border-t border-white/[0.05] text-[11px] text-stone-400 flex items-center justify-between">
            <span>Optional Asian-Indian Consensus Interpretation:</span>
            <span className="text-stone-300 font-semibold">{bmiData.asianCategory}</span>
          </div>
        </div>
      </div>

      {/* Height & Goals Editor Card */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-6 shadow-2xl space-y-4">
        <h3 className="text-sm font-bold text-white">Update Height & Goal Target</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Height Input */}
          <div className="rounded-2xl border border-white/[0.06] bg-[#0c0c10] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-300">
              <span>Height</span>
              <div className="flex gap-1 text-[11px]">
                <button
                  onClick={() => setHeightMode('cm')}
                  className={`px-2 py-0.5 rounded ${heightMode === 'cm' ? 'bg-[#e05d38] text-white font-bold' : 'text-stone-400'}`}
                >
                  cm
                </button>
                <button
                  onClick={() => setHeightMode('ft_in')}
                  className={`px-2 py-0.5 rounded ${heightMode === 'ft_in' ? 'bg-[#e05d38] text-white font-bold' : 'text-stone-400'}`}
                >
                  ft / in
                </button>
              </div>
            </div>

            {heightMode === 'cm' ? (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={heightCmInput}
                  onChange={(e) => setHeightCmInput(parseInt(e.target.value, 10) || 170)}
                  className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-3.5 py-2 text-sm font-bold text-white focus:border-[#e05d38] focus:outline-none"
                />
                <button
                  onClick={handleSaveHeight}
                  className="rounded-xl bg-[#222230] hover:bg-[#2c2c3e] px-4 py-2 text-xs font-bold text-white transition"
                >
                  Save
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Feet"
                  value={feetInput}
                  onChange={(e) => setFeetInput(parseInt(e.target.value, 10) || 5)}
                  className="w-1/2 rounded-xl border border-white/[0.08] bg-[#1a1a24] px-3 py-2 text-xs font-bold text-white focus:border-[#e05d38] focus:outline-none"
                />
                <input
                  type="number"
                  placeholder="Inches"
                  value={inchesInput}
                  onChange={(e) => setInchesInput(parseInt(e.target.value, 10) || 0)}
                  className="w-1/2 rounded-xl border border-white/[0.08] bg-[#1a1a24] px-3 py-2 text-xs font-bold text-white focus:border-[#e05d38] focus:outline-none"
                />
                <button
                  onClick={handleSaveHeight}
                  className="rounded-xl bg-[#222230] hover:bg-[#2c2c3e] px-4 py-2 text-xs font-bold text-white transition"
                >
                  Save
                </button>
              </div>
            )}
          </div>

          {/* Goal Weight Input */}
          <div className="rounded-2xl border border-white/[0.06] bg-[#0c0c10] p-4 space-y-2.5">
            <span className="block text-xs font-semibold text-stone-300">Goal Weight (kg)</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="0.5"
                value={goalInput}
                onChange={(e) => setGoalInput(parseFloat(e.target.value) || 70)}
                className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-3.5 py-2 text-sm font-bold text-white focus:border-[#e05d38] focus:outline-none"
              />
              <button
                onClick={handleSaveGoal}
                className="rounded-xl bg-[#222230] hover:bg-[#2c2c3e] px-4 py-2 text-xs font-bold text-white transition"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Weight History Table */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#13131a] p-6 shadow-2xl space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Weight Log History</h3>
          <span className="text-xs text-stone-400">{sortedEntries.length} entries</span>
        </div>

        <div className="divide-y divide-white/[0.04] max-h-64 overflow-y-auto">
          {[...sortedEntries].reverse().map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between py-3 px-2 text-xs hover:bg-white/[0.02] transition rounded-lg"
            >
              <div>
                <span className="font-bold text-white">
                  {isLbs ? kgToLbs(entry.weightKg) : entry.weightKg} {profile.weightUnit}
                </span>
                <span className="text-stone-400 ml-2 font-mono text-[11px]">{entry.date}</span>
                {entry.notes && (
                  <p className="text-[11px] text-stone-400 italic mt-0.5">{entry.notes}</p>
                )}
              </div>

              <button
                onClick={() => onDeleteWeight(entry.id)}
                className="p-1.5 text-stone-500 hover:text-rose-400 rounded-lg transition"
                title="Delete weight entry"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
