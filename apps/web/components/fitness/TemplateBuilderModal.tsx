// Custom Workout Template Creator & Editor Modal
"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Dumbbell, Plus, Trash2, X } from "lucide-react";
import { ExercisePickerModal } from "./ExercisePickerModal";
import type { Exercise, WorkoutTemplate } from "./types";

interface TemplateExerciseDraft {
  exerciseId: string;
  targetSets: number;
  targetReps: string;
  restSeconds: number;
}

interface TemplateBuilderModalProps {
  open: boolean;
  editingTemplate?: WorkoutTemplate | null;
  exercises: Exercise[];
  onClose: () => void;
  onSave: (data: {
    templateId?: string;
    name: string;
    category: string;
    description?: string;
    estimatedMinutes: number;
    exercises: TemplateExerciseDraft[];
  }) => Promise<unknown>;
}

export function TemplateBuilderModal({
  open,
  editingTemplate,
  exercises,
  onClose,
  onSave,
}: TemplateBuilderModalProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Custom");
  const [description, setDescription] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState("45");
  const [items, setItems] = useState<TemplateExerciseDraft[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingTemplate) {
      setName(editingTemplate.name);
      setCategory(editingTemplate.category || "Custom");
      setDescription(editingTemplate.description || "");
      setEstimatedMinutes(String(editingTemplate.estimatedMinutes || 45));
      setItems(
        editingTemplate.exercises.map((e) => ({
          exerciseId: e.exerciseId,
          targetSets: e.targetSets,
          targetReps: e.targetReps,
          restSeconds: e.restSeconds,
        })),
      );
    } else {
      setName("");
      setCategory("Custom");
      setDescription("");
      setEstimatedMinutes("45");
      setItems([]);
    }
  }, [open, editingTemplate]);

  if (!open) return null;

  const exMap = new Map(exercises.map((e) => [e.id, e]));

  const handleAddExercise = (exerciseId: string) => {
    const ex = exMap.get(exerciseId);
    setItems((prev) => [
      ...prev,
      {
        exerciseId,
        targetSets: 3,
        targetReps: "8-12",
        restSeconds: ex?.defaultRestSeconds ?? 90,
      },
    ]);
  };

  const handleUpdateItem = (
    idx: number,
    patch: Partial<TemplateExerciseDraft>,
  ) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    );
  };

  const handleRemoveItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || items.length === 0) return;
    setSaving(true);
    try {
      await onSave({
        templateId: editingTemplate?.id,
        name: name.trim(),
        category,
        description: description.trim() || undefined,
        estimatedMinutes: Math.max(5, Number(estimatedMinutes) || 45),
        exercises: items,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[var(--surface-card)] border border-[var(--h)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--h)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-[var(--accent)] border border-blue-500/20 flex items-center justify-center">
              <Dumbbell size={18} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--i)]">
                {editingTemplate
                  ? "Edit Workout Template"
                  : "Create Custom Workout Template"}
              </h2>
              <p className="text-[11px] text-[var(--m)]">
                Build a reusable routine with target sets, reps, and rest timers
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="bt !w-8 !h-8"
            title="Close"
          >
            <X size={14} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 flex flex-col gap-4 overflow-y-auto styled-scrollbar"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] font-medium text-[var(--m)]">
                Template Name
              </span>
              <input
                type="text"
                required
                placeholder="e.g., Upper Body Hypertrophy"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="in !h-9 text-xs"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[var(--m)]">
                Category
              </span>
              <div className="relative">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-9 pl-3 pr-8 rounded-lg bg-[var(--bg)] border border-[var(--h)] text-xs text-[var(--i)] appearance-none cursor-pointer"
                >
                  <option value="Custom" className="bg-[var(--bg)]">
                    Custom
                  </option>
                  <option value="Push/Pull/Legs" className="bg-[var(--bg)]">
                    Push/Pull/Legs
                  </option>
                  <option value="Upper/Lower" className="bg-[var(--bg)]">
                    Upper/Lower
                  </option>
                  <option value="Full Body" className="bg-[var(--bg)]">
                    Full Body
                  </option>
                </select>
                <ChevronDown
                  size={13}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--m)] pointer-events-none"
                />
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <label className="flex flex-col gap-1 sm:col-span-3">
              <span className="text-[11px] font-medium text-[var(--m)]">
                Description
              </span>
              <input
                type="text"
                placeholder="Focus, split notes, or progression cues..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="in !h-9 text-xs"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[var(--m)]">
                Est. Minutes
              </span>
              <input
                type="number"
                min="5"
                max="240"
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                className="in !h-9 text-xs"
              />
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--i)]">
                Exercises ({items.length})
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="bt !w-auto !h-8 px-3 text-xs"
              >
                <Plus size={13} />
                <span>Add Exercise</span>
              </button>
            </div>

            {items.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-[var(--h)] text-center text-xs text-[var(--m)]">
                Click &ldquo;Add Exercise&rdquo; to build your template.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {items.map((item, idx) => {
                  const ex = exMap.get(item.exerciseId);
                  return (
                    <div
                      key={`${item.exerciseId}-${idx}`}
                      className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--h)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--i)] truncate">
                          {idx + 1}. {ex?.name ?? "Exercise"}
                        </div>
                        <div className="text-[11px] text-[var(--m)]">
                          {ex?.muscleGroup} · {ex?.equipment}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label className="flex flex-col gap-0.5 w-16">
                          <span className="text-[10px] text-[var(--m)]">
                            Sets
                          </span>
                          <input
                            type="number"
                            min="1"
                            max="20"
                            value={item.targetSets}
                            onChange={(e) =>
                              handleUpdateItem(idx, {
                                targetSets: Math.max(
                                  1,
                                  Number(e.target.value) || 1,
                                ),
                              })
                            }
                            className="in !h-7 text-xs px-2"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5 w-20">
                          <span className="text-[10px] text-[var(--m)]">
                            Reps
                          </span>
                          <input
                            type="text"
                            value={item.targetReps}
                            onChange={(e) =>
                              handleUpdateItem(idx, {
                                targetReps: e.target.value,
                              })
                            }
                            className="in !h-7 text-xs px-2"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5 w-18">
                          <span className="text-[10px] text-[var(--m)]">
                            Rest (s)
                          </span>
                          <input
                            type="number"
                            min="0"
                            max="600"
                            value={item.restSeconds}
                            onChange={(e) =>
                              handleUpdateItem(idx, {
                                restSeconds: Math.max(
                                  0,
                                  Number(e.target.value) || 0,
                                ),
                              })
                            }
                            className="in !h-7 text-xs px-2"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="bt !w-7 !h-7 mt-3 text-rose-500"
                          title="Remove exercise"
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

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--h)]">
            <button
              type="button"
              onClick={onClose}
              className="bt !w-auto !h-9 px-4 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim() || items.length === 0}
              className="bt p !w-auto !h-9 px-5 text-xs disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingTemplate
                  ? "Save Changes"
                  : "Create Template"}
            </button>
          </div>
        </form>
      </div>

      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handleAddExercise}
      />
    </div>
  );
}
