// Searchable Exercise Picker Modal with muscle & equipment filters
"use client";

import { memo, useState, useMemo, useDeferredValue, useCallback } from "react";
import { AlertTriangle, ChevronDown, Plus, Search, X } from "lucide-react";
import { useFitness } from "@/hook/fitness";
import { MUSCLE_GROUPS } from "@/lib/fitnessUtils";
import type { EquipmentType, Exercise, MuscleGroup } from "./types";

interface ExercisePickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (exerciseId: string) => void;
}

const EQUIPMENT_LIST: EquipmentType[] = [
  "Barbell",
  "Dumbbell",
  "Cable",
  "Machine",
  "Bodyweight",
  "Kettlebell",
  "Band",
];

const INITIAL_VISIBLE_COUNT = 35;
const LOAD_MORE_STEP = 35;

interface ExercisePickerRowProps {
  exercise: Exercise;
  isAvoided: boolean;
  onPick: (exerciseId: string) => void;
}

const ExercisePickerRow = memo(function ExercisePickerRow({
  exercise,
  isAvoided,
  onPick,
}: ExercisePickerRowProps) {
  return (
    <button
      type="button"
      onClick={() => onPick(exercise.id)}
      className="w-full flex items-center justify-between p-3 rounded-xl border border-[var(--h)] bg-[var(--bg)] hover:bg-[var(--s)] transition-colors text-left cursor-pointer"
    >
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-[var(--i)]">
            {exercise.name}
          </span>
          {isAvoided && (
            <span className="badge-pill bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 flex items-center gap-1">
              <AlertTriangle size={10} />
              Injury Caution
            </span>
          )}
        </div>
        <span className="text-xs text-[var(--m)]">
          {exercise.muscleGroup} · {exercise.equipment} · Rest{" "}
          {exercise.defaultRestSeconds}s
        </span>
      </div>
      <span className="ib !w-7 !h-7 shrink-0">
        <Plus size={14} />
      </span>
    </button>
  );
});

export function ExercisePickerModal({
  open,
  onClose,
  onSelect,
}: ExercisePickerModalProps) {
  if (!open) return null;

  return <ExercisePickerModalContent onClose={onClose} onSelect={onSelect} />;
}

function ExercisePickerModalContent({
  onClose,
  onSelect,
}: Omit<ExercisePickerModalProps, "open">) {
  const { exercises, injuries } = useFitness();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [muscle, setMuscle] = useState<MuscleGroup | "All">("All");
  const [equipment, setEquipment] = useState<EquipmentType | "All">("All");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);

  const avoidedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const inj of injuries) {
      if (inj.status !== "Resolved") {
        for (const id of inj.avoidExerciseIds) ids.add(id);
      }
    }
    return ids;
  }, [injuries]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return exercises.filter((ex) => {
      const matchQuery = !q || ex.name.toLowerCase().includes(q);
      const matchMuscle = muscle === "All" || ex.muscleGroup === muscle;
      const matchEquip = equipment === "All" || ex.equipment === equipment;
      return matchQuery && matchMuscle && matchEquip;
    });
  }, [exercises, deferredQuery, muscle, equipment]);

  const visibleExercises = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount],
  );

  const handlePick = useCallback(
    (exerciseId: string) => {
      onSelect(exerciseId);
      onClose();
    },
    [onSelect, onClose],
  );

  const handleListScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const el = e.currentTarget;
      if (
        visibleCount < filtered.length &&
        el.scrollHeight - el.scrollTop - el.clientHeight < 160
      ) {
        setVisibleCount((prev) =>
          Math.min(filtered.length, prev + LOAD_MORE_STEP),
        );
      }
    },
    [visibleCount, filtered.length],
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[var(--bg)] border border-[var(--h)] rounded-2xl shadow-lg overflow-hidden flex flex-col max-h-[82vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--h)] bg-[var(--surface-card)]">
          <h2 className="text-sm font-semibold text-[var(--i)]">
            Add Exercise to Workout
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="ib !w-8 !h-8"
            aria-label="Close"
          >
            <X size={15} />
          </button>
        </div>

        {/* Search & Filters */}
        <div className="p-4 border-b border-[var(--h)] flex flex-col gap-3">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--m)]"
            />
            <input
              type="text"
              autoFocus
              placeholder="Search exercises..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(INITIAL_VISIBLE_COUNT);
              }}
              className="in in-prefix !h-9 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <select
                value={muscle}
                onChange={(e) => {
                  setMuscle(e.target.value as MuscleGroup | "All");
                  setVisibleCount(INITIAL_VISIBLE_COUNT);
                }}
                className="w-full h-9 pl-3 pr-8 rounded-lg bg-[var(--s)] border border-[var(--h)] text-xs font-medium text-[var(--i)] appearance-none cursor-pointer"
              >
                <option value="All" className="bg-[var(--bg)] text-[var(--i)]">
                  All Muscles
                </option>
                {MUSCLE_GROUPS.map((m) => (
                  <option
                    key={m}
                    value={m}
                    className="bg-[var(--bg)] text-[var(--i)]"
                  >
                    {m}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={13}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--m)] pointer-events-none"
              />
            </div>

            <div className="relative">
              <select
                value={equipment}
                onChange={(e) => {
                  setEquipment(e.target.value as EquipmentType | "All");
                  setVisibleCount(INITIAL_VISIBLE_COUNT);
                }}
                className="w-full h-9 pl-3 pr-8 rounded-lg bg-[var(--s)] border border-[var(--h)] text-xs font-medium text-[var(--i)] appearance-none cursor-pointer"
              >
                <option value="All" className="bg-[var(--bg)] text-[var(--i)]">
                  All Equipment
                </option>
                {EQUIPMENT_LIST.map((eq) => (
                  <option
                    key={eq}
                    value={eq}
                    className="bg-[var(--bg)] text-[var(--i)]"
                  >
                    {eq}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={13}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--m)] pointer-events-none"
              />
            </div>
          </div>
        </div>

        {/* Exercise List */}
        <div
          onScroll={handleListScroll}
          className="p-3 overflow-y-auto styled-scrollbar flex flex-col gap-1.5"
        >
          {filtered.length === 0 ? (
            <p className="text-xs text-[var(--m)] text-center py-6">
              No exercises match your filters.
            </p>
          ) : (
            <>
              {visibleExercises.map((ex) => (
                <ExercisePickerRow
                  key={ex.id}
                  exercise={ex}
                  isAvoided={avoidedIds.has(ex.id)}
                  onPick={handlePick}
                />
              ))}
              {visibleCount < filtered.length && (
                <button
                  type="button"
                  onClick={() =>
                    setVisibleCount((prev) =>
                      Math.min(filtered.length, prev + LOAD_MORE_STEP),
                    )
                  }
                  className="mt-1 py-2 rounded-xl border border-[var(--h)] bg-[var(--s)] text-xs font-medium text-[var(--m)] hover:text-[var(--i)] transition-colors cursor-pointer"
                >
                  Show more ({filtered.length - visibleCount} remaining)
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
