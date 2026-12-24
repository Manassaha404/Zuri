"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Lock,
  Pencil,
  Tag,
  Trash2,
} from "lucide-react";
import type { QuickNoteItem } from "./types";

interface QuickNoteCardProps {
  note: QuickNoteItem;
  onEdit: (note: QuickNoteItem) => void;
  onDelete: (note: QuickNoteItem) => void;
}

function formatRelativeTimestamp(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
}

export function QuickNoteCard({ note, onEdit, onDelete }: QuickNoteCardProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy(e: React.MouseEvent) {
    e.stopPropagation();
    if (note.decryptionError) return;
    const textToCopy = note.content || note.title;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard write failure in restricted contexts
    }
  }

  return (
    <article
      onClick={() => {
        if (!note.decryptionError) {
          onEdit(note);
        }
      }}
      className={`group flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors min-w-0 ${
        note.decryptionError
          ? "border-red-500/30 bg-red-500/5"
          : "border-[var(--h)] bg-[var(--surface-card)] hover:border-[var(--m)] cursor-pointer"
      }`}
    >
      <div className="flex flex-col gap-2 min-w-0">
        {/* Title row */}
        <div className="flex items-start justify-between gap-2 min-w-0">
          <h3 className="text-sm font-semibold text-[var(--i)] truncate leading-snug">
            {note.decryptionError
              ? "Unable to decrypt note"
              : note.title || "Untitled note"}
          </h3>
          {note.decryptionError ? (
            <AlertTriangle
              size={14}
              className="text-red-500 shrink-0 mt-0.5"
              aria-label="Decryption error"
            />
          ) : (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--m)] shrink-0 mt-0.5"
              title="AES-256-GCM encrypted"
            >
              <Lock size={11} className="text-[#0ea5e9]" />
              <span>AES</span>
            </span>
          )}
        </div>

        {/* Body preview */}
        {note.decryptionError ? (
          <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed">
            This note could not be decrypted with the active vault key.
          </p>
        ) : (
          <p className="text-xs text-[var(--b)] leading-relaxed line-clamp-4 whitespace-pre-wrap break-words min-h-[3rem]">
            {note.content || "No content"}
          </p>
        )}

        {/* Tag chips */}
        {!note.decryptionError && note.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {note.tags.slice(0, 5).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--h)] bg-[var(--bg)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--m)] max-w-full truncate"
              >
                <Tag size={9} className="shrink-0" />
                <span className="truncate">{tag}</span>
              </span>
            ))}
            {note.tags.length > 5 && (
              <span className="text-[10.5px] text-[var(--m)]">
                +{note.tags.length - 5}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer metadata & quick actions */}
      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--h)]/80">
        <span className="text-[11px] text-[var(--m)] truncate">
          Updated {formatRelativeTimestamp(note.updatedAt)}
        </span>

        <div
          className="flex items-center gap-1 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {!note.decryptionError && (
            <>
              <button
                type="button"
                onClick={(e) => void handleCopy(e)}
                title={copied ? "Copied" : "Copy content"}
                aria-label="Copy note content"
                className="w-7 h-7 rounded-lg border border-transparent hover:border-[var(--h)] hover:bg-[var(--bg)] text-[var(--m)] hover:text-[var(--i)] flex items-center justify-center active:scale-[0.99] transition-colors"
              >
                {copied ? (
                  <Check size={13} className="text-emerald-500" />
                ) : (
                  <Copy size={13} />
                )}
              </button>

              <button
                type="button"
                onClick={() => onEdit(note)}
                title="Edit note"
                aria-label="Edit note"
                className="w-7 h-7 rounded-lg border border-transparent hover:border-[var(--h)] hover:bg-[var(--bg)] text-[var(--m)] hover:text-[var(--i)] flex items-center justify-center active:scale-[0.99] transition-colors"
              >
                <Pencil size={13} />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onDelete(note)}
            title="Delete note"
            aria-label="Delete note"
            className="w-7 h-7 rounded-lg border border-transparent hover:border-red-500/30 hover:bg-red-500/10 text-[var(--m)] hover:text-red-500 flex items-center justify-center active:scale-[0.99] transition-colors"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </article>
  );
}
