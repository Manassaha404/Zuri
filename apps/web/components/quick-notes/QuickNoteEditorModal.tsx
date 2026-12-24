"use client";

import { useState, useEffect } from "react";
import { Loader2, Lock, Plus, Tag, X } from "lucide-react";
import type { QuickNoteFormValues, QuickNoteItem } from "./types";

interface QuickNoteEditorModalProps {
  isOpen: boolean;
  editingNote: QuickNoteItem | null;
  onClose: () => void;
  onSave: (values: QuickNoteFormValues) => Promise<void>;
  isMutating: boolean;
}

export function QuickNoteEditorModal({
  isOpen,
  editingNote,
  onClose,
  onSave,
  isMutating,
}: QuickNoteEditorModalProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(editingNote?.title ?? "");
      setContent(editingNote?.content ?? "");
      setTags(editingNote?.tags ?? []);
      setTagInput("");
      setError(null);
    }
  }, [isOpen, editingNote]);

  if (!isOpen) return null;

  function addTag(raw: string) {
    const cleaned = raw
      .trim()
      .replace(/^,+|,+$/g, "")
      .trim();
    if (!cleaned) return;
    if (tags.includes(cleaned)) {
      setTagInput("");
      return;
    }
    setTags((prev) => [...prev, cleaned]);
    setTagInput("");
  }

  function handleTagKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === "Backspace" && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  }

  function removeTag(tagToRemove: string) {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const pendingTag = tagInput
      .trim()
      .replace(/^,+|,+$/g, "")
      .trim();
    const finalTags =
      pendingTag && !tags.includes(pendingTag) ? [...tags, pendingTag] : tags;

    if (!title.trim() && !content.trim()) {
      setError("Please add a title or content for your note.");
      return;
    }

    try {
      await onSave({
        title: title.trim() || "Untitled note",
        content,
        tags: finalTags,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save encrypted note.",
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto styled-scrollbar"
      onClick={() => {
        if (!isMutating) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-note-editor-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-[var(--h)] bg-[var(--surface-card)] shadow-[0_1px_3px_rgba(0,0,0,0.08)] overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--h)]">
          <div className="flex items-center gap-2 min-w-0">
            <Lock size={15} className="text-[#0ea5e9] shrink-0" />
            <h2
              id="quick-note-editor-title"
              className="text-base font-semibold tracking-[-0.02em] text-[var(--i)] truncate"
            >
              {editingNote ? "Edit encrypted note" : "New encrypted note"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isMutating}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)] transition-colors disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-4 p-5"
        >
          {/* Title */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="quick-note-title"
              className="text-xs font-medium text-[var(--i)]"
            >
              Title
            </label>
            <input
              id="quick-note-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Note title (encrypted locally)"
              autoFocus
              className="w-full h-10 rounded-lg border border-[var(--h)] bg-[var(--bg)] px-3 text-sm text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)] transition-colors"
            />
          </div>

          {/* Tags */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="quick-note-tags"
              className="text-xs font-medium text-[var(--i)]"
            >
              Tags
            </label>
            <div className="flex flex-wrap items-center gap-1.5 min-h-[2.5rem] rounded-lg border border-[var(--h)] bg-[var(--bg)] px-2.5 py-1.5 focus-within:border-[var(--p)] transition-colors">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--h)] bg-[var(--s)] px-2 py-0.5 text-[11px] font-medium text-[var(--i)]"
                >
                  <Tag size={10} className="text-[var(--m)] shrink-0" />
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                    className="text-[var(--m)] hover:text-[var(--i)] transition-colors"
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}
              <input
                id="quick-note-tags"
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                onBlur={() => {
                  if (tagInput.trim()) addTag(tagInput);
                }}
                placeholder={
                  tags.length === 0
                    ? "Type a tag and press Enter or comma..."
                    : "Add tag..."
                }
                className="flex-1 min-w-[140px] bg-transparent border-0 outline-none text-xs text-[var(--i)] placeholder:text-[var(--m)] py-0.5"
              />
              {tagInput.trim() && (
                <button
                  type="button"
                  onClick={() => addTag(tagInput)}
                  aria-label="Add tag"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--s)] text-[11px] font-medium text-[var(--i)] hover:bg-[var(--h)] transition-colors"
                >
                  <Plus size={11} />
                  <span>Add</span>
                </button>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="quick-note-content"
              className="text-xs font-medium text-[var(--i)]"
            >
              Content
            </label>
            <textarea
              id="quick-note-content"
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Write sensitive notes, codes, or private thoughts..."
              rows={8}
              className="w-full rounded-lg border border-[var(--h)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)] transition-colors resize-y min-h-[160px] max-h-[380px] overflow-y-auto styled-scrollbar leading-relaxed"
            />
          </div>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          {/* Security footer + actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[var(--h)]">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--m)]">
              <Lock size={11} className="text-[#0ea5e9] shrink-0" />
              <span>
                Encrypted in your browser with AES-256-GCM · Fresh 96-bit IV on
                every save
              </span>
            </span>

            <div className="flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                disabled={isMutating}
                className="h-9 px-3.5 rounded-lg border border-[var(--h)] bg-[var(--bg)] text-xs font-medium text-[var(--i)] hover:bg-[var(--s)] hover:border-[var(--m)] active:scale-[0.99] transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isMutating}
                className="h-9 px-4 rounded-lg bg-[var(--p)] text-[var(--pt)] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 active:scale-[0.99] transition-colors disabled:opacity-50"
              >
                {isMutating ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Encrypting...</span>
                  </>
                ) : (
                  <span>{editingNote ? "Save Changes" : "Save Note"}</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
