"use client";

import { useState } from "react";
import {
  KeyRound,
  Loader2,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useInitUIStore, useUIStore } from "@/store/uiStore";
import { useQuickNotes } from "@/hook/quick-notes";
import { QuickNoteVaultSetup } from "./QuickNoteVaultSetup";
import { QuickNoteRecoveryKeyModal } from "./QuickNoteRecoveryKeyModal";
import { QuickNoteVaultUnlock } from "./QuickNoteVaultUnlock";
import { QuickNoteCard } from "./QuickNoteCard";
import { QuickNoteEditorModal } from "./QuickNoteEditorModal";
import { QuickNoteChangePasswordModal } from "./QuickNoteChangePasswordModal";
import type { QuickNoteFormValues, QuickNoteItem } from "./types";

export function QuickNotesWorkspace() {
  useInitUIStore();
  const { darkMode, toggleTheme } = useUIStore();

  const {
    isLoadingVault,
    hasVault,
    isUnlocked,
    pendingRecoveryKey,
    notes,
    allTags,
    totalEncryptedCount,
    isLoadingNotes,
    isDecrypting,
    searchQuery,
    setSearchQuery,
    selectedTag,
    setSelectedTag,
    setupVault,
    acknowledgeRecoveryKey,
    unlockWithPassword,
    recoverWithKey,
    changePassword,
    lockVault,
    resetVault,
    createNote,
    updateNote,
    deleteNote,
    isMutating,
  } = useQuickNotes();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<QuickNoteItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuickNoteItem | null>(null);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  function handleOpenCreate() {
    setEditingNote(null);
    setEditorOpen(true);
  }

  function handleOpenEdit(note: QuickNoteItem) {
    setEditingNote(note);
    setEditorOpen(true);
  }

  async function handleSaveNote(values: QuickNoteFormValues) {
    if (editingNote) {
      await updateNote({
        noteId: editingNote.noteId,
        title: values.title,
        content: values.content,
        tags: values.tags,
      });
    } else {
      await createNote(values);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    await deleteNote(deleteTarget.noteId);
    setDeleteTarget(null);
  }

  return (
    <div className="min-h-full w-full flex flex-col bg-[var(--bg)] text-[var(--b)] overflow-x-hidden">
      <div className="max-w-6xl mx-auto w-full flex-1 flex flex-col px-4 sm:px-6 lg:px-8 py-6 sm:py-8 gap-6 min-w-0">
        {/* Editorial header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.03em] text-[var(--i)] truncate">
                Quick Notes
              </h1>
              <span className="badge-pill inline-flex items-center gap-1.5 bg-[var(--s)] text-[var(--m)] border border-[var(--h)]">
                <ShieldCheck size={12} className="text-[#0ea5e9]" />
                <span>End-to-End Encrypted</span>
              </span>
            </div>
            <p className="text-xs text-[var(--m)] mt-1 truncate">
              Private encrypted notes vault protected locally with AES-256-GCM.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isUnlocked && hasVault && !pendingRecoveryKey && (
              <>
                <button
                  type="button"
                  onClick={() => setChangePasswordOpen(true)}
                  title="Change vault password"
                  className="h-9 px-3 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs font-medium text-[var(--i)] hover:border-[var(--m)] active:scale-[0.99] inline-flex items-center gap-1.5 transition-colors"
                >
                  <KeyRound size={14} className="text-[var(--m)]" />
                  <span className="hidden sm:inline">Change Password</span>
                </button>

                <button
                  type="button"
                  onClick={lockVault}
                  title="Lock vault"
                  className="h-9 px-3 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs font-medium text-[var(--i)] hover:border-[var(--m)] active:scale-[0.99] inline-flex items-center gap-1.5 transition-colors"
                >
                  <Lock size={14} className="text-[var(--m)]" />
                  <span className="hidden sm:inline">Lock Vault</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="h-9 px-3.5 rounded-lg bg-[var(--p)] text-[var(--pt)] text-xs font-semibold hover:opacity-90 active:scale-[0.99] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Plus size={15} />
                  <span>New Note</span>
                </button>
              </>
            )}

            <ThemeToggle
              darkMode={darkMode}
              onToggle={toggleTheme}
              className="w-9 h-9 border border-[var(--h)] bg-[var(--s)] text-[var(--m)] hover:text-[var(--i)]"
              size={17}
            />
          </div>
        </header>

        {/* Body states */}
        {isLoadingVault ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 min-h-[280px]">
            <Loader2 size={24} className="animate-spin text-[var(--m)]" />
            <span className="text-xs text-[var(--m)]">
              Loading encrypted vault...
            </span>
          </div>
        ) : !hasVault ? (
          <QuickNoteVaultSetup
            onSetupVault={setupVault}
            isMutating={isMutating}
          />
        ) : pendingRecoveryKey ? (
          <QuickNoteRecoveryKeyModal
            recoveryKey={pendingRecoveryKey}
            onAcknowledge={acknowledgeRecoveryKey}
          />
        ) : !isUnlocked ? (
          <QuickNoteVaultUnlock
            totalEncryptedCount={totalEncryptedCount}
            onUnlock={unlockWithPassword}
            onRecover={recoverWithKey}
            onResetVault={resetVault}
            isMutating={isMutating}
          />
        ) : (
          <div className="flex flex-col gap-5 min-w-0">
            {/* Search & tag filters */}
            <div className="flex flex-col gap-3 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative w-full sm:w-80">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--m)] pointer-events-none"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search decrypted notes..."
                    className="w-full h-9 rounded-lg border border-[var(--h)] bg-[var(--s)] pl-9 pr-8 text-xs text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-[var(--m)] hover:text-[var(--i)] transition-colors"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs text-[var(--m)] shrink-0">
                  {(isLoadingNotes || isDecrypting) && (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 size={13} className="animate-spin" />
                      <span>
                        {isDecrypting ? "Decrypting..." : "Loading..."}
                      </span>
                    </span>
                  )}
                  <span className="badge-pill bg-[var(--s)] border border-[var(--h)] text-[var(--m)]">
                    {notes.length} {notes.length === 1 ? "note" : "notes"}
                  </span>
                </div>
              </div>

              {/* Tag pills */}
              {allTags.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 styled-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedTag(null)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium border transition-colors ${
                      selectedTag === null
                        ? "bg-[var(--p)] text-[var(--pt)] border-[var(--p)]"
                        : "bg-[var(--s)] text-[var(--m)] border-[var(--h)] hover:text-[var(--i)]"
                    }`}
                  >
                    All tags
                  </button>
                  {allTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setSelectedTag(selectedTag === tag ? null : tag)
                      }
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium border transition-colors ${
                        selectedTag === tag
                          ? "bg-[var(--p)] text-[var(--pt)] border-[var(--p)]"
                          : "bg-[var(--s)] text-[var(--m)] border-[var(--h)] hover:text-[var(--i)]"
                      }`}
                    >
                      <Tag size={10} />
                      <span>{tag}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notes grid or empty state */}
            {isLoadingNotes && notes.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-20">
                <Loader2 size={22} className="animate-spin text-[var(--m)]" />
                <p className="text-xs text-[var(--m)]">
                  Fetching and decrypting your notes...
                </p>
              </div>
            ) : notes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--h)] bg-[var(--s)]/50 px-6 py-16 flex flex-col items-center justify-center text-center gap-3">
                <div className="w-11 h-11 rounded-2xl border border-[var(--h)] bg-[var(--bg)] flex items-center justify-center text-[var(--m)]">
                  <Lock size={20} />
                </div>
                <div className="flex flex-col gap-1 max-w-sm">
                  <h3 className="text-sm font-semibold text-[var(--i)]">
                    {searchQuery || selectedTag
                      ? "No matching notes found"
                      : "Your encrypted vault is empty"}
                  </h3>
                  <p className="text-xs text-[var(--m)] leading-relaxed">
                    {searchQuery || selectedTag
                      ? "Try adjusting your search query or clearing the active tag filter."
                      : "Create your first Quick Note. Everything is encrypted in your browser before leaving your device."}
                  </p>
                </div>
                {searchQuery || selectedTag ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedTag(null);
                    }}
                    className="h-9 px-3.5 rounded-lg border border-[var(--h)] bg-[var(--bg)] text-xs font-medium text-[var(--i)] hover:bg-[var(--s)] active:scale-[0.99] transition-colors mt-1"
                  >
                    Clear filters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenCreate}
                    className="h-9 px-4 rounded-lg bg-[var(--p)] text-[var(--pt)] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 active:scale-[0.99] transition-colors mt-1"
                  >
                    <Plus size={14} />
                    <span>Create First Note</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0">
                {notes.map((note) => (
                  <QuickNoteCard
                    key={note.noteId}
                    note={note}
                    onEdit={handleOpenEdit}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Editor modal */}
      <QuickNoteEditorModal
        isOpen={editorOpen}
        editingNote={editingNote}
        onClose={() => {
          setEditorOpen(false);
          setEditingNote(null);
        }}
        onSave={handleSaveNote}
        isMutating={isMutating}
      />

      {/* Change password modal */}
      <QuickNoteChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        onChangePassword={changePassword}
        isMutating={isMutating}
      />

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto styled-scrollbar"
          onClick={() => {
            if (!isMutating) setDeleteTarget(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-quick-note-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--h)] bg-[var(--surface-card)] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-center shrink-0 text-red-600 dark:text-red-400">
                <Trash2 size={16} />
              </div>
              <div className="min-w-0">
                <h3
                  id="delete-quick-note-title"
                  className="text-base font-semibold text-[var(--i)]"
                >
                  Delete note?
                </h3>
                <p className="text-xs text-[var(--m)] mt-1 leading-relaxed break-words">
                  &ldquo;
                  {deleteTarget.decryptionError
                    ? "Encrypted note"
                    : deleteTarget.title || "Untitled note"}
                  &rdquo; will be permanently deleted from your vault.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isMutating}
                className="h-9 px-3.5 rounded-lg border border-[var(--h)] bg-[var(--bg)] text-xs font-medium text-[var(--i)] hover:bg-[var(--s)] active:scale-[0.99] transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={isMutating}
                className="h-9 px-3.5 rounded-lg bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-red-700 active:scale-[0.99] transition-colors disabled:opacity-50"
              >
                {isMutating ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Trash2 size={13} />
                )}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
