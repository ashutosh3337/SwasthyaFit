import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, ArrowRight, ArrowLeft, Check, Flame, Trophy, Heart, Activity } from 'lucide-react';
import { UserProfile } from '../types';
import {
  calculateBMI,
  calculateRecommendedTargets,
  feetInchesToCm,
} from '../utils/nutrition';

interface OnboardingModalProps {
  isOpen: boolean;
  onComplete: (profile: UserProfile) => void;
  initialProfile: UserProfile;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onComplete,
  initialProfile,
}) => {
  const [step, setStep] = useState<number>(1);

  // Form State
  const [name, setName] = useState(initialProfile.name || '');
  const [age, setAge] = useState(initialProfile.age || 26);
  const [gender, setGender] = useState<'male' | 'female' | 'other'>(initialProfile.gender || 'male');

  const [heightCm, setHeightCm] = useState(initialProfile.heightCm || 172);
  const [weightKg, setWeightKg] = useState(initialProfile.weightKg || 74);
  const [goalWeightKg, setGoalWeightKg] = useState(initialProfile.goalWeightKg || 68);

  const [goalType, setGoalType] = useState<'lose' | 'maintain' | 'gain'>(
    initialProfile.goalType || 'lose'
  );
  const [activityLevel, setActivityLevel] = useState<UserProfile['activityLevel']>(
    initialProfile.activityLevel || 'moderately_active'
  );
  const [dietaryPreference, setDietaryPreference] = useState<UserProfile['dietaryPreference']>(
    initialProfile.dietaryPreference || 'vegetarian'
  );

  if (!isOpen) return null;

  // Auto-calculated suggestions based on current inputs
  const recommended = calculateRecommendedTargets({
    gender,
    age,
    weightKg,
    heightCm,
    activityLevel,
    goalType,
    dietaryPreference,
  });

  const bmiData = calculateBMI(weightKg, heightCm);

  const handleNext = () => {
    if (step < 4) {
      setStep(step + 1);
    } else {
      // Complete!
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {}

      const finalProfile: UserProfile = {
        ...initialProfile,
        name: name.trim() || 'Fitness Champion',
        age: Number(age) || 25,
        gender,
        heightCm: Number(heightCm) || 170,
        weightKg: Number(weightKg) || 70,
        goalWeightKg: Number(goalWeightKg) || 68,
        activityLevel,
        goalType,
        dietaryPreference,
        calorieTarget: recommended.calorieTarget,
        proteinTargetG: recommended.proteinTargetG,
        carbsTargetG: recommended.carbsTargetG,
        fatTargetG: recommended.fatTargetG,
        fiberTargetG: recommended.fiberTargetG,
        waterTargetMl: recommended.waterTargetMl,
        isOnboarded: true,
      };

      onComplete(finalProfile);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative flex flex-col w-full max-w-lg rounded-3xl border border-white/[0.08] bg-[#13131a] text-stone-100 shadow-2xl overflow-hidden">
        {/* Progress header */}
        <div className="border-b border-white/[0.06] bg-[#1a1a24]/50 px-6 py-4">
          <div className="flex items-center justify-between text-xs text-stone-400 font-semibold mb-2">
            <span className="text-[#e05d38] font-bold">Step {step} of 4</span>
            <span className="text-white font-medium">
              {step === 1 && 'Personal Profile'}
              {step === 2 && 'Body Metrics & BMI'}
              {step === 3 && 'Fitness Goal & Lifestyle'}
              {step === 4 && 'Calorie & Macro Targets'}
            </span>
          </div>

          <div className="flex h-1.5 w-full rounded-full bg-[#1a1a24] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#e05d38] to-[#d4af37] transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        {/* Step Body */}
        <div className="p-6 space-y-5">
          {/* STEP 1: PERSONAL DETAILS */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e05d38]/10 border border-[#e05d38]/20 text-[11px] font-bold uppercase tracking-wider text-[#e05d38] mb-2">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Welcome to SwasthyaFit</span>
                </div>
                <h3 className="text-2xl font-black text-white tracking-tight">Personalize Your Journey 🇮🇳</h3>
                <p className="text-xs text-stone-400 mt-1">
                  Calibrated for authentic Indian nutrition, household measures, and Asian-Indian body composition.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Your Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Arjun, Ananya, Vikram"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-4 py-3 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1.5">Age</label>
                  <input
                    type="number"
                    min="14"
                    max="90"
                    value={age}
                    onChange={(e) => setAge(parseInt(e.target.value, 10) || 25)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-4 py-2.5 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1.5">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-4 py-2.5 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: BODY METRICS */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-black text-white tracking-tight">Body Measurements</h3>
                <p className="text-xs text-stone-400 mt-1">
                  Used to calculate your Basal Metabolic Rate (BMR) and Asian-Indian BMI classification.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(parseInt(e.target.value, 10) || 170)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-4 py-2.5 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                  />
                  <span className="text-[10px] text-stone-400 mt-1 block">
                    ~ {Math.floor(heightCm / 30.48)}' {Math.round((heightCm % 30.48) / 2.54)}"
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                    Current Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={weightKg}
                    onChange={(e) => setWeightKg(parseFloat(e.target.value) || 70)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-4 py-2.5 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                  />
                  <span className="text-[10px] text-stone-400 mt-1 block">
                    ~ {Math.round(weightKg * 2.20462)} lbs
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Goal Target Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={goalWeightKg}
                  onChange={(e) => setGoalWeightKg(parseFloat(e.target.value) || 68)}
                  className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-4 py-2.5 text-sm font-bold text-[#d4af37] focus:border-[#e05d38] focus:outline-none"
                />
              </div>

              {/* BMI Instant Feedback Card */}
              <div className="rounded-2xl border border-white/[0.06] bg-[#0c0c10] p-4 flex items-center justify-between text-xs">
                <div>
                  <span className="text-stone-400">Calculated BMI:</span>
                  <div className="font-extrabold text-white text-base mt-0.5">{bmiData.bmi}</div>
                </div>
                <div className="text-right">
                  <span
                    className="font-bold px-2.5 py-1 rounded-md"
                    style={{ backgroundColor: `${bmiData.color}25`, color: bmiData.color }}
                  >
                    {bmiData.asianCategory}
                  </span>
                  <p className="text-[10px] text-stone-400 mt-1">
                    Healthy: {bmiData.healthyWeightRangeKg.min}-{bmiData.healthyWeightRangeKg.max} kg
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: FITNESS GOAL & ACTIVITY */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-black text-white tracking-tight">Goal & Lifestyle</h3>
                <p className="text-xs text-stone-400 mt-1">
                  Tailors your daily caloric deficit or surplus safely according to ICMR standards.
                </p>
              </div>

              {/* Primary Goal Selector */}
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'lose', label: 'Lose Fat', desc: 'Safe Deficit', icon: '🔥' },
                  { id: 'maintain', label: 'Maintain', desc: 'Recomposition', icon: '⚖️' },
                  { id: 'gain', label: 'Build Muscle', desc: 'Lean Surplus', icon: '💪' },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGoalType(g.id as any)}
                    className={`p-3.5 rounded-2xl border text-center transition ${
                      goalType === g.id
                        ? 'border-[#e05d38] bg-[#e05d38]/15 text-white ring-1 ring-[#e05d38]'
                        : 'border-white/[0.06] bg-[#1a1a24] text-stone-300 hover:bg-[#20202c]'
                    }`}
                  >
                    <span className="text-2xl mb-1.5 block">{g.icon}</span>
                    <span className="text-xs font-bold block">{g.label}</span>
                    <span className="text-[10px] text-stone-400">{g.desc}</span>
                  </button>
                ))}
              </div>

              {/* Activity Level Selector */}
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-2">
                  Daily Physical Activity Level
                </label>
                <div className="space-y-2">
                  {[
                    { id: 'sedentary', label: 'Sedentary', desc: 'Desk job, minimal active movement' },
                    { id: 'lightly_active', label: 'Lightly Active', desc: '1-3 days workout or ~6k daily steps' },
                    { id: 'moderately_active', label: 'Moderately Active', desc: '3-5 days workout / brisk walks' },
                    { id: 'very_active', label: 'Very Active', desc: '6-7 days hard training or sports match' },
                  ].map((a) => (
                    <div
                      key={a.id}
                      onClick={() => setActivityLevel(a.id as any)}
                      className={`cursor-pointer rounded-xl border p-3 flex items-center justify-between text-xs transition ${
                        activityLevel === a.id
                          ? 'border-[#e05d38] bg-[#e05d38]/10 text-white font-semibold'
                          : 'border-white/[0.06] bg-[#1a1a24] text-stone-400 hover:bg-[#20202c]'
                      }`}
                    >
                      <div>
                        <div className="text-stone-200 font-medium">{a.label}</div>
                        <div className="text-[10px] text-stone-400">{a.desc}</div>
                      </div>
                      {activityLevel === a.id && <Check className="h-4 w-4 text-[#e05d38]" />}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: DIET & SUGGESTED TARGETS */}
          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-black text-white tracking-tight">Your Customized Plan</h3>
                <p className="text-xs text-stone-400 mt-1">
                  Scientifically computed from Mifflin-St Jeor formula and Indian nutritional profiles.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Dietary Preference
                </label>
                <select
                  value={dietaryPreference}
                  onChange={(e) => setDietaryPreference(e.target.value as any)}
                  className="w-full rounded-xl border border-white/[0.08] bg-[#1a1a24] px-4 py-2.5 text-xs text-white focus:border-[#e05d38] focus:outline-none"
                >
                  <option value="vegetarian">Vegetarian (शाकाहारी)</option>
                  <option value="eggetarian">Eggetarian</option>
                  <option value="non_vegetarian">Non-Vegetarian</option>
                  <option value="jain">Jain / Sattvic (No Onion/Garlic)</option>
                  <option value="vegan">Vegan</option>
                </select>
              </div>

              {/* Recommended Targets Card */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#0c0c10] p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                    Recommended Daily Target
                  </span>
                  <span className="text-xs font-bold text-[#6e9975]">TDEE: {recommended.tdee} kcal</span>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-black text-white tracking-tight">{recommended.calorieTarget}</span>
                  <span className="text-sm font-semibold text-stone-400">calories / day</span>
                </div>

                {/* Macro breakdown */}
                <div className="grid grid-cols-4 gap-2 text-center text-xs pt-3 border-t border-white/[0.06]">
                  <div className="rounded-xl bg-[#1a1a24] p-2.5">
                    <div className="font-extrabold text-[#6e9975]">{recommended.proteinTargetG}g</div>
                    <div className="text-[10px] text-stone-400 mt-0.5">Protein</div>
                  </div>
                  <div className="rounded-xl bg-[#1a1a24] p-2.5">
                    <div className="font-extrabold text-[#d4af37]">{recommended.carbsTargetG}g</div>
                    <div className="text-[10px] text-stone-400 mt-0.5">Carbs</div>
                  </div>
                  <div className="rounded-xl bg-[#1a1a24] p-2.5">
                    <div className="font-extrabold text-[#e05d38]">{recommended.fatTargetG}g</div>
                    <div className="text-[10px] text-stone-400 mt-0.5">Fat</div>
                  </div>
                  <div className="rounded-xl bg-[#1a1a24] p-2.5">
                    <div className="font-extrabold text-[#8fa89b]">{recommended.fiberTargetG}g</div>
                    <div className="text-[10px] text-stone-400 mt-0.5">Fiber</div>
                  </div>
                </div>

                <p className="text-[11px] text-stone-400 text-center">
                  Daily hydration goal: <strong className="text-white">{recommended.waterTargetMl} ml</strong> (~12 glasses)
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="flex items-center justify-between border-t border-white/[0.06] bg-[#1a1a24]/50 p-4">
          {step > 1 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] px-4 py-2.5 text-xs font-bold text-stone-300 hover:bg-white/[0.04] transition"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={handleNext}
            className="flex items-center gap-2 rounded-xl bg-[#e05d38] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#d0532f] shadow-lg shadow-[#e05d38]/20 transition active:scale-95"
          >
            <span>{step === 4 ? 'Launch SwasthyaFit' : 'Next Step'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
