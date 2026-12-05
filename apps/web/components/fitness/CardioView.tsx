// Dedicated Cardio, Steps Auto-Calculator & Cardio Analytics View
"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Award,
  Bike,
  Flame,
  Footprints,
  HeartPulse,
  MapPin,
  Plus,
  Sparkles,
  Timer,
  Trash2,
  Waves,
} from "lucide-react";
import { useFitness } from "@/hook/fitness";
import {
  autoCalculateCardio,
  computeCardioAnalytics,
  toDateKey,
} from "@/lib/fitnessUtils";
import type { CardioActivityType } from "./types";

const STEP_PRESETS = [1000, 2500, 5000, 8000, 10000];

const ACTIVITY_META: Record<
  CardioActivityType,
  { label: string; color: string; bg: string }
> = {
  walk: {
    label: "Walk",
    color: "text-emerald-500",
    bg: "bg-emerald-500/10 border-emerald-500/25",
  },
  run: {
    label: "Run",
    color: "text-orange-500",
    bg: "bg-orange-500/10 border-orange-500/25",
  },
  cycle: {
    label: "Cycle",
    color: "text-blue-500",
    bg: "bg-blue-500/10 border-blue-500/25",
  },
  swim: {
    label: "Swim",
    color: "text-cyan-500",
    bg: "bg-cyan-500/10 border-cyan-500/25",
  },
};

export function CardioView() {
  const { cardioSessions, userProfile, addCardioSession, deleteCardioSession } =
    useFitness();

  const [type, setType] = useState<CardioActivityType>("walk");
  const [date, setDate] = useState(toDateKey());
  const [stepsInput, setStepsInput] = useState("5000");
  const [manualDist, setManualDist] = useState("");
  const [manualDur, setManualDur] = useState("");
  const [manualCals, setManualCals] = useState("");
  const [heartRate, setHeartRate] = useState("");
  const [notes, setNotes] = useState("");
  const [filterType, setFilterType] = useState<CardioActivityType | "all">(
    "all",
  );
  const [saving, setSaving] = useState(false);

  const dailyStepGoal = userProfile?.dailyStepGoal ?? 10000;
  const isStepActivity = type === "walk" || type === "run";

  // Live auto-calculation preview from steps + body profile
  const preview = useMemo(
    () =>
      autoCalculateCardio({
        type,
        steps: isStepActivity ? Number(stepsInput) || 0 : 0,
        distanceKm: manualDist ? Number(manualDist) : undefined,
        durationMinutes: manualDur ? Number(manualDur) : undefined,
        userProfile,
      }),
    [type, isStepActivity, stepsInput, manualDist, manualDur, userProfile],
  );

  const effectiveDist = manualDist
    ? Number(manualDist) || 0
    : preview.distanceKm;
  const effectiveDur = manualDur
    ? Number(manualDur) || 1
    : preview.durationMinutes;
  const effectiveCals = manualCals ? Number(manualCals) || 0 : preview.calories;

  const analytics = useMemo(
    () => computeCardioAnalytics(cardioSessions, dailyStepGoal),
    [cardioSessions, dailyStepGoal],
  );

  const maxTrendSteps = Math.max(
    dailyStepGoal,
    ...analytics.dailyTrend.map((d) => d.steps),
    1000,
  );

  const filteredSessions = useMemo(
    () =>
      filterType === "all"
        ? cardioSessions
        : cardioSessions.filter((c) => c.type === filterType),
    [cardioSessions, filterType],
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addCardioSession({
        type,
        date,
        steps: isStepActivity ? preview.steps : 0,
        distanceKm: effectiveDist,
        durationMinutes: effectiveDur,
        paceMinPerKm:
          effectiveDist > 0
            ? Math.round((effectiveDur / effectiveDist) * 10) / 10
            : undefined,
        strideLengthCm: isStepActivity ? preview.strideLengthCm : undefined,
        isAutoCalculated: !manualDist && !manualDur && !manualCals,
        heartRateAvg: heartRate ? Number(heartRate) : undefined,
        calories: effectiveCals,
        notes: notes.trim() || undefined,
      });
      setManualDist("");
      setManualDur("");
      setManualCals("");
      setHeartRate("");
      setNotes("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[var(--surface-card)] border border-[var(--h)] flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-[var(--m)]">
            <span className="flex items-center gap-1.5">
              <Footprints size={13} className="text-emerald-500" />
              Today&apos;s Steps
            </span>
            <span className="text-[11px] font-semibold text-emerald-500">
              {analytics.todayGoalPct}%
            </span>
          </div>
          <div className="text-2xl font-bold text-[var(--i)]">
            {analytics.todaySteps.toLocaleString()}
          </div>
          <div className="w-full h-1.5 rounded-full bg-[var(--bg)] overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${analytics.todayGoalPct}%` }}
            />
          </div>
          <span className="text-[11px] text-[var(--m)]">
            Goal: {dailyStepGoal.toLocaleString()} steps ·{" "}
            {analytics.todayDistanceKm} km
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--surface-card)] border border-[var(--h)] flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-xs text-[var(--m)]">
            <Flame size={13} className="text-orange-500" />
            <span>30-Day Cardio Burn</span>
          </div>
          <div className="text-2xl font-bold text-[var(--i)] mt-1">
            {analytics.monthCalories.toLocaleString()}{" "}
            <span className="text-xs font-normal text-[var(--m)]">kcal</span>
          </div>
          <span className="text-[11px] text-[var(--m)]">
            7d: {analytics.weekCalories.toLocaleString()} kcal ·{" "}
            {analytics.weekMinutes} min
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--surface-card)] border border-[var(--h)] flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-xs text-[var(--m)]">
            <MapPin size={13} className="text-blue-500" />
            <span>30-Day Distance</span>
          </div>
          <div className="text-2xl font-bold text-[var(--i)] mt-1">
            {analytics.monthDistanceKm}{" "}
            <span className="text-xs font-normal text-[var(--m)]">km</span>
          </div>
          <span className="text-[11px] text-[var(--m)]">
            7d Avg: {analytics.weekAvgSteps.toLocaleString()} steps/day
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--surface-card)] border border-[var(--h)] flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-xs text-[var(--m)]">
            <Award size={13} className="text-amber-500" />
            <span>Cardio Streak</span>
          </div>
          <div className="text-2xl font-bold text-[var(--i)] mt-1">
            {analytics.streak}{" "}
            <span className="text-xs font-normal text-[var(--m)]">days</span>
          </div>
          <span className="text-[11px] text-[var(--m)]">
            Best Day: {analytics.records.bestDaySteps.toLocaleString()} steps
          </span>
        </div>
      </div>

      {/* Main Grid: Smart Logger + Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Smart Step & Cardio Logger */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 bg-[var(--surface-card)] border border-[var(--h)] rounded-2xl p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--i)] flex items-center gap-2">
                <Footprints size={16} className="text-emerald-500" />
                Log Cardio &amp; Steps
              </h2>
              <p className="text-xs text-[var(--m)]">
                Enter steps to auto-calculate distance, duration &amp; calories
              </p>
            </div>
          </div>

          {/* Activity Type Pills */}
          <div className="grid grid-cols-4 gap-2">
            {(["walk", "run", "cycle", "swim"] as CardioActivityType[]).map(
              (t) => {
                const active = type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`h-9 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      active
                        ? "bg-[var(--p)] text-[var(--pt)] border-transparent"
                        : "bg-[var(--bg)] border-[var(--h)] text-[var(--m)] hover:text-[var(--i)]"
                    }`}
                  >
                    {t === "walk" && <Footprints size={13} />}
                    {t === "run" && <Activity size={13} />}
                    {t === "cycle" && <Bike size={13} />}
                    {t === "swim" && <Waves size={13} />}
                    <span className="capitalize">{t}</span>
                  </button>
                );
              },
            )}
          </div>

          {/* Steps Input + Quick Presets */}
          {isStepActivity && (
            <div className="flex flex-col gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-[var(--i)]">
                  Steps
                </span>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  className="in !h-10 text-sm font-semibold"
                  placeholder="e.g., 8000"
                />
              </label>
              <div className="flex items-center flex-wrap gap-1.5">
                {STEP_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setStepsInput(String(preset))}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                      Number(stepsInput) === preset
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                        : "bg-[var(--bg)] border-[var(--h)] text-[var(--m)] hover:text-[var(--i)]"
                    }`}
                  >
                    {preset.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Auto-Calculated Live Preview Banner */}
          <div className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <Sparkles size={12} /> Auto-Calculated Estimates
              </span>
              <span className="text-[var(--m)]">
                {userProfile?.weightKg ?? 70} kg · Stride{" "}
                {preview.strideLengthCm} cm
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-lg bg-[var(--bg)] border border-[var(--h)]">
                <div className="text-[10px] text-[var(--m)]">Distance</div>
                <div className="text-xs font-bold text-[var(--i)]">
                  {effectiveDist} km
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--bg)] border border-[var(--h)]">
                <div className="text-[10px] text-[var(--m)]">Duration</div>
                <div className="text-xs font-bold text-[var(--i)]">
                  {effectiveDur} min
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--bg)] border border-[var(--h)]">
                <div className="text-[10px] text-[var(--m)]">Calories</div>
                <div className="text-xs font-bold text-orange-500">
                  {effectiveCals} kcal
                </div>
              </div>
            </div>
          </div>

          {/* Optional Manual Overrides + Date / HR */}
          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--m)]">
                Distance (km, optional)
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder={String(preview.distanceKm)}
                value={manualDist}
                onChange={(e) => setManualDist(e.target.value)}
                className="in !h-8 text-xs"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--m)]">
                Duration (min, optional)
              </span>
              <input
                type="number"
                min="1"
                placeholder={String(preview.durationMinutes)}
                value={manualDur}
                onChange={(e) => setManualDur(e.target.value)}
                className="in !h-8 text-xs"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--m)]">
                Calories (kcal, optional)
              </span>
              <input
                type="number"
                min="0"
                placeholder={String(preview.calories)}
                value={manualCals}
                onChange={(e) => setManualCals(e.target.value)}
                className="in !h-8 text-xs"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--m)]">Avg HR (bpm)</span>
              <input
                type="number"
                min="40"
                max="230"
                placeholder="135"
                value={heartRate}
                onChange={(e) => setHeartRate(e.target.value)}
                className="in !h-8 text-xs"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--m)]">Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="in !h-8 text-xs"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--m)]">Notes</span>
              <input
                type="text"
                placeholder="Morning walk, park..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="in !h-8 text-xs"
              />
            </label>
          </div>

          <button type="submit" disabled={saving} className="bt p !h-9 text-xs">
            <Plus size={14} />
            <span>{saving ? "Saving..." : "Save Cardio Session"}</span>
          </button>
        </form>

        {/* Cardio Analytics Panel */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* 14-Day Steps Trend Chart */}
          <div className="bg-[var(--surface-card)] border border-[var(--h)] rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--i)]">
                  14-Day Steps &amp; Goal Consistency
                </h3>
                <p className="text-xs text-[var(--m)]">
                  Green bars indicate days reaching your{" "}
                  {dailyStepGoal.toLocaleString()} step goal
                </p>
              </div>
              <span className="badge-pill text-[var(--m)]">
                7d: {analytics.weekSteps.toLocaleString()} steps
              </span>
            </div>

            <div className="h-44 flex items-end gap-1.5 pt-4 border-b border-[var(--h)] pb-2">
              {analytics.dailyTrend.map((d) => {
                const heightPct = Math.max(
                  4,
                  Math.round((d.steps / maxTrendSteps) * 100),
                );
                return (
                  <div
                    key={d.date}
                    className="flex-1 flex flex-col items-center justify-end gap-1 h-full group"
                    title={`${d.date}: ${d.steps.toLocaleString()} steps · ${d.calories} kcal · ${Math.round(d.distanceKm * 100) / 100} km`}
                  >
                    <span className="text-[9px] text-[var(--m)] opacity-0 group-hover:opacity-100 transition-opacity">
                      {d.steps > 0 ? `${(d.steps / 1000).toFixed(1)}k` : ""}
                    </span>
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        d.steps === 0
                          ? "bg-[var(--h)]"
                          : d.goalMet
                            ? "bg-emerald-500"
                            : "bg-blue-500/75"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[9px] text-[var(--m)]">
                      {d.label.slice(3)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Activity Type Breakdown */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(["walk", "run", "cycle", "swim"] as CardioActivityType[]).map(
                (t) => {
                  const meta = ACTIVITY_META[t];
                  const stat = analytics.byType[t];
                  return (
                    <div
                      key={t}
                      className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--h)] flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-semibold ${meta.color}`}>
                          {meta.label}
                        </span>
                        <span className="text-[10px] text-[var(--m)]">
                          {stat.count}×
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[var(--i)]">
                        {Math.round(stat.distanceKm * 10) / 10} km
                      </div>
                      <div className="text-[10px] text-[var(--m)]">
                        {stat.calories.toLocaleString()} kcal · {stat.minutes}m
                      </div>
                    </div>
                  );
                },
              )}
            </div>
          </div>

          {/* Personal Cardio Records */}
          <div className="bg-[var(--surface-card)] border border-[var(--h)] rounded-2xl p-5 flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-[var(--i)] flex items-center gap-2">
              <HeartPulse size={15} className="text-rose-500" />
              Personal Cardio Records
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--h)]">
                <div className="text-[10px] text-[var(--m)]">
                  Best Day Steps
                </div>
                <div className="text-sm font-bold text-[var(--i)] mt-0.5">
                  {analytics.records.bestDaySteps.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--h)]">
                <div className="text-[10px] text-[var(--m)]">
                  Longest Distance
                </div>
                <div className="text-sm font-bold text-[var(--i)] mt-0.5">
                  {analytics.records.bestDistance} km
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--h)]">
                <div className="text-[10px] text-[var(--m)]">
                  Max Calorie Burn
                </div>
                <div className="text-sm font-bold text-orange-500 mt-0.5">
                  {analytics.records.bestCalories} kcal
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--h)]">
                <div className="text-[10px] text-[var(--m)]">
                  Longest Session
                </div>
                <div className="text-sm font-bold text-[var(--i)] mt-0.5 flex items-center gap-1">
                  <Timer size={12} className="text-[var(--m)]" />
                  {analytics.records.bestDuration} min
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cardio History List */}
      <div className="bg-[var(--surface-card)] border border-[var(--h)] rounded-2xl p-5 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[var(--i)]">
            Cardio Session History ({filteredSessions.length})
          </h3>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(["all", "walk", "run", "cycle", "swim"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilterType(f)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer capitalize ${
                  filterType === f
                    ? "bg-[var(--p)] text-[var(--pt)] border-transparent"
                    : "bg-[var(--bg)] border-[var(--h)] text-[var(--m)]"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {filteredSessions.length === 0 ? (
          <p className="text-xs text-[var(--m)] py-4 text-center">
            No cardio sessions logged yet. Add your steps or a session above!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredSessions.map((c) => {
              const meta = ACTIVITY_META[c.type] ?? ACTIVITY_META.walk;
              const pace =
                c.paceMinPerKm ??
                (c.distanceKm > 0
                  ? Math.round((c.durationMinutes / c.distanceKm) * 10) / 10
                  : 0);
              return (
                <div
                  key={c.id}
                  className="p-3.5 rounded-xl bg-[var(--bg)] border border-[var(--h)] flex items-center justify-between gap-3"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`badge-pill ${meta.bg} ${meta.color} capitalize`}
                      >
                        {c.type}
                      </span>
                      <span className="text-xs font-semibold text-[var(--i)]">
                        {c.steps > 0
                          ? `${c.steps.toLocaleString()} steps · `
                          : ""}
                        {c.distanceKm} km
                      </span>
                      <span className="text-[11px] text-[var(--m)]">
                        {c.date}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--m)]">
                      {c.durationMinutes} min
                      {pace > 0 ? ` · ${pace} min/km` : ""}
                      {c.heartRateAvg ? ` · ${c.heartRateAvg} bpm` : ""}
                      {c.notes ? ` · ${c.notes}` : ""}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-orange-500">
                      {c.calories} kcal
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteCardioSession(c.id)}
                      className="bt !w-7 !h-7 text-[var(--m)] hover:text-rose-500"
                      title="Delete session"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
