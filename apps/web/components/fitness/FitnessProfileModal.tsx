// One-time onboarding & anytime body profile editor modal
"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Footprints, Ruler, Scale, User, X } from "lucide-react";
import { computeBMI, estimateStrideLengthCm } from "@/lib/fitnessUtils";
import type { FitnessUserProfile } from "./types";

interface FitnessProfileModalProps {
  open: boolean;
  isOnboarding?: boolean;
  profile: FitnessUserProfile | null;
  onClose: () => void;
  onSave: (data: {
    heightCm?: number;
    weightKg?: number;
    age?: number;
    gender?: "male" | "female" | "other";
    activityLevel:
      | "sedentary"
      | "light"
      | "moderate"
      | "active"
      | "very_active";
    fitnessGoal: "lose_weight" | "maintain" | "build_muscle" | "endurance";
    dailyStepGoal: number;
    strideLengthCm?: number;
    isOnboarded: boolean;
  }) => Promise<unknown>;
}

export function FitnessProfileModal({
  open,
  isOnboarding = false,
  profile,
  onClose,
  onSave,
}: FitnessProfileModalProps) {
  const [heightCm, setHeightCm] = useState("172");
  const [weightKg, setWeightKg] = useState("72");
  const [age, setAge] = useState("26");
  const [gender, setGender] = useState<"male" | "female" | "other">("male");
  const [activityLevel, setActivityLevel] =
    useState<FitnessUserProfile["activityLevel"]>("moderate");
  const [fitnessGoal, setFitnessGoal] =
    useState<FitnessUserProfile["fitnessGoal"]>("maintain");
  const [dailyStepGoal, setDailyStepGoal] = useState("10000");
  const [strideLengthCm, setStrideLengthCm] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (profile) {
      if (profile.heightCm) setHeightCm(String(profile.heightCm));
      if (profile.weightKg) setWeightKg(String(profile.weightKg));
      if (profile.age) setAge(String(profile.age));
      if (profile.gender) setGender(profile.gender);
      setActivityLevel(profile.activityLevel || "moderate");
      setFitnessGoal(profile.fitnessGoal || "maintain");
      setDailyStepGoal(String(profile.dailyStepGoal || 10000));
      setStrideLengthCm(
        profile.strideLengthCm ? String(profile.strideLengthCm) : "",
      );
    }
  }, [open, profile]);

  if (!open) return null;

  const numH = Number(heightCm) || undefined;
  const numW = Number(weightKg) || undefined;
  const bmi = computeBMI(numW, numH);
  const autoStride = estimateStrideLengthCm(numH, gender, "walk");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        heightCm: numH,
        weightKg: numW,
        age: Number(age) || undefined,
        gender,
        activityLevel,
        fitnessGoal,
        dailyStepGoal: Math.max(500, Number(dailyStepGoal) || 10000),
        strideLengthCm: Number(strideLengthCm) || autoStride,
        isOnboarded: true,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[var(--surface-card)] border border-[var(--h)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--h)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-[var(--accent)] border border-blue-500/20 flex items-center justify-center">
              <User size={18} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--i)]">
                {isOnboarding
                  ? "Set Up Your Body Profile"
                  : "Body & Cardio Profile"}
              </h2>
              <p className="text-[11px] text-[var(--m)]">
                {isOnboarding
                  ? "Saved once to auto-calculate cardio calories, distance & track body metrics"
                  : "Update your body info anytime — weight changes are tracked automatically"}
              </p>
            </div>
          </div>
          {!isOnboarding && (
            <button
              type="button"
              onClick={onClose}
              className="bt !w-8 !h-8"
              title="Close"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 flex flex-col gap-4 overflow-y-auto styled-scrollbar"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[var(--m)] flex items-center gap-1">
                <Ruler size={11} /> Height (cm)
              </span>
              <input
                type="number"
                step="0.5"
                min="50"
                max="260"
                required
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="in !h-9 text-xs"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[var(--m)] flex items-center gap-1">
                <Scale size={11} /> Weight (kg)
              </span>
              <input
                type="number"
                step="0.1"
                min="20"
                max="400"
                required
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="in !h-9 text-xs"
              />
            </label>

            <label className="flex flex-col gap-1 col-span-2 sm:col-span-1">
              <span className="text-[11px] font-medium text-[var(--m)]">
                Age
              </span>
              <input
                type="number"
                min="10"
                max="120"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="in !h-9 text-xs"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[var(--m)]">
                Gender
              </span>
              <div className="relative">
                <select
                  value={gender}
                  onChange={(e) =>
                    setGender(e.target.value as "male" | "female" | "other")
                  }
                  className="w-full h-9 pl-3 pr-8 rounded-lg bg-[var(--bg)] border border-[var(--h)] text-xs text-[var(--i)] appearance-none cursor-pointer"
                >
                  <option value="male" className="bg-[var(--bg)]">
                    Male
                  </option>
                  <option value="female" className="bg-[var(--bg)]">
                    Female
                  </option>
                  <option value="other" className="bg-[var(--bg)]">
                    Other
                  </option>
                </select>
                <ChevronDown
                  size={13}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--m)] pointer-events-none"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[var(--m)]">
                Fitness Goal
              </span>
              <div className="relative">
                <select
                  value={fitnessGoal}
                  onChange={(e) =>
                    setFitnessGoal(
                      e.target.value as FitnessUserProfile["fitnessGoal"],
                    )
                  }
                  className="w-full h-9 pl-3 pr-8 rounded-lg bg-[var(--bg)] border border-[var(--h)] text-xs text-[var(--i)] appearance-none cursor-pointer"
                >
                  <option value="lose_weight" className="bg-[var(--bg)]">
                    Lose Weight / Fat Loss
                  </option>
                  <option value="maintain" className="bg-[var(--bg)]">
                    Maintain &amp; Stay Fit
                  </option>
                  <option value="build_muscle" className="bg-[var(--bg)]">
                    Build Muscle
                  </option>
                  <option value="endurance" className="bg-[var(--bg)]">
                    Cardio &amp; Endurance
                  </option>
                </select>
                <ChevronDown
                  size={13}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--m)] pointer-events-none"
                />
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[var(--m)] flex items-center gap-1">
                <Footprints size={11} /> Daily Step Goal
              </span>
              <input
                type="number"
                step="500"
                min="1000"
                max="50000"
                value={dailyStepGoal}
                onChange={(e) => setDailyStepGoal(e.target.value)}
                className="in !h-9 text-xs"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[var(--m)]">
                Walk Stride (cm, auto: {autoStride})
              </span>
              <input
                type="number"
                step="0.5"
                min="30"
                max="150"
                placeholder={String(autoStride)}
                value={strideLengthCm}
                onChange={(e) => setStrideLengthCm(e.target.value)}
                className="in !h-9 text-xs"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-[var(--m)]">
              Activity Level
            </span>
            <div className="relative">
              <select
                value={activityLevel}
                onChange={(e) =>
                  setActivityLevel(
                    e.target.value as FitnessUserProfile["activityLevel"],
                  )
                }
                className="w-full h-9 pl-3 pr-8 rounded-lg bg-[var(--bg)] border border-[var(--h)] text-xs text-[var(--i)] appearance-none cursor-pointer"
              >
                <option value="sedentary" className="bg-[var(--bg)]">
                  Sedentary (Desk job, little exercise)
                </option>
                <option value="light" className="bg-[var(--bg)]">
                  Lightly Active (1–3 days/week)
                </option>
                <option value="moderate" className="bg-[var(--bg)]">
                  Moderately Active (3–5 days/week)
                </option>
                <option value="active" className="bg-[var(--bg)]">
                  Very Active (6–7 days/week)
                </option>
                <option value="very_active" className="bg-[var(--bg)]">
                  Athlete / Physical Job
                </option>
              </select>
              <ChevronDown
                size={13}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--m)] pointer-events-none"
              />
            </div>
          </label>

          {/* Live Body Snapshot */}
          <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--h)] flex items-center justify-between text-xs">
            <div>
              <span className="text-[var(--m)]">Estimated BMI: </span>
              <strong className="text-[var(--i)]">
                {bmi ? `${bmi.bmi} (${bmi.label})` : "—"}
              </strong>
            </div>
            <div>
              <span className="text-[var(--m)]">Walk Stride: </span>
              <strong className="text-[var(--i)]">
                {strideLengthCm || autoStride} cm
              </strong>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--h)]">
            {!isOnboarding && (
              <button
                type="button"
                onClick={onClose}
                className="bt !w-auto !h-9 px-4 text-xs"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="bt p !w-auto !h-9 px-5 text-xs"
            >
              {saving
                ? "Saving..."
                : isOnboarding
                  ? "Save & Continue"
                  : "Update Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
