"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldAlert,
  Trash2,
} from "lucide-react";

interface QuickNoteVaultUnlockProps {
  totalEncryptedCount: number;
  onUnlock: (password: string) => Promise<void>;
  onRecover: (recoveryKey: string, newPassword: string) => Promise<void>;
  onResetVault: () => Promise<void>;
  isMutating: boolean;
}

type UnlockMode = "password" | "recovery";

export function QuickNoteVaultUnlock({
  totalEncryptedCount,
  onUnlock,
  onRecover,
  onResetVault,
  isMutating,
}: QuickNoteVaultUnlockProps) {
  const [mode, setMode] = useState<UnlockMode>("password");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [recoveryKey, setRecoveryKey] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");

  async function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await onUnlock(password);
      setPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Incorrect vault password. Please try again.",
      );
    }
  }

  async function handleRecoverSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!recoveryKey.trim()) {
      setError("Please enter your recovery key.");
      return;
    }
    if (newPassword.length < 8) {
      setError("New vault password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      await onRecover(recoveryKey.trim(), newPassword);
      setRecoveryKey("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Recovery failed. Please verify your recovery key.",
      );
    }
  }

  async function handleConfirmReset() {
    setError(null);
    try {
      await onResetVault();
      setResetModalOpen(false);
      setResetConfirmText("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to reset the vault.",
      );
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--h)] bg-[var(--surface-card)] p-6 sm:p-7 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-12 h-12 rounded-2xl border border-[var(--h)] bg-[var(--bg)] flex items-center justify-center text-[var(--i)] mb-3">
            <Lock size={22} />
          </div>
          <h2 className="text-lg font-semibold tracking-[-0.025em] text-[var(--i)]">
            {mode === "password" ? "Unlock Quick Notes" : "Recover your vault"}
          </h2>
          <p className="text-xs text-[var(--m)] mt-1">
            {mode === "password"
              ? "Enter your vault password to decrypt notes in this browser."
              : "Use your one-time recovery key to set a new vault password."}
          </p>
          <span className="badge-pill mt-3 inline-flex items-center gap-1.5 bg-[var(--bg)] text-[var(--m)] border border-[var(--h)]">
            <Lock size={11} className="text-[#0ea5e9]" />
            <span>
              {totalEncryptedCount}{" "}
              {totalEncryptedCount === 1 ? "encrypted note" : "encrypted notes"}
            </span>
          </span>
        </div>

        {/* Mode toggle */}
        <div className="nav-pill-group grid grid-cols-2 p-1 rounded-full bg-[var(--s)] border border-[var(--h)] mb-5">
          <button
            type="button"
            onClick={() => {
              setMode("password");
              setError(null);
            }}
            className={`nav-pill-item rounded-full text-xs font-semibold px-3 py-1.5 transition-colors ${
              mode === "password"
                ? "bg-[var(--p)] text-[var(--pt)]"
                : "text-[var(--m)] hover:text-[var(--i)]"
            }`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("recovery");
              setError(null);
            }}
            className={`nav-pill-item rounded-full text-xs font-semibold px-3 py-1.5 transition-colors ${
              mode === "recovery"
                ? "bg-[var(--p)] text-[var(--pt)]"
                : "text-[var(--m)] hover:text-[var(--i)]"
            }`}
          >
            Use recovery key
          </button>
        </div>

        {mode === "password" ? (
          <form
            onSubmit={(e) => void handleUnlockSubmit(e)}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="vault-unlock-password"
                className="text-xs font-medium text-[var(--i)]"
              >
                Vault password
              </label>
              <div className="relative">
                <input
                  id="vault-unlock-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter your vault password"
                  autoComplete="current-password"
                  autoFocus
                  required
                  className="w-full h-10 rounded-lg border border-[var(--h)] bg-[var(--bg)] pl-3 pr-10 text-sm text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)] transition-colors"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isMutating || !password}
              className="w-full h-10 rounded-lg bg-[var(--p)] text-[var(--pt)] text-sm font-semibold flex items-center justify-center gap-2 transition-colors hover:opacity-90 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isMutating ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Unlocking...</span>
                </>
              ) : (
                <>
                  <Lock size={15} />
                  <span>Unlock Vault</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <form
            onSubmit={(e) => void handleRecoverSubmit(e)}
            className="flex flex-col gap-3.5"
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="vault-recovery-key"
                className="text-xs font-medium text-[var(--i)]"
              >
                Recovery key
              </label>
              <input
                id="vault-recovery-key"
                type="text"
                value={recoveryKey}
                onChange={(e) => {
                  setRecoveryKey(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Paste your recovery key"
                autoComplete="off"
                autoFocus
                required
                className="w-full h-10 rounded-lg border border-[var(--h)] bg-[var(--bg)] px-3 text-xs font-mono text-[var(--i)] placeholder:text-[var(--m)] placeholder:font-sans focus:outline-none focus:border-[var(--p)] transition-colors"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="vault-recovery-new-password"
                className="text-xs font-medium text-[var(--i)]"
              >
                New vault password
              </label>
              <div className="relative">
                <input
                  id="vault-recovery-new-password"
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  required
                  className="w-full h-10 rounded-lg border border-[var(--h)] bg-[var(--bg)] pl-3 pr-10 text-sm text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={
                    showNewPassword ? "Hide password" : "Show password"
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)] transition-colors"
                >
                  {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="vault-recovery-confirm-password"
                className="text-xs font-medium text-[var(--i)]"
              >
                Confirm new password
              </label>
              <input
                id="vault-recovery-confirm-password"
                type={showNewPassword ? "text" : "password"}
                value={confirmNewPassword}
                onChange={(e) => {
                  setConfirmNewPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Re-enter new password"
                autoComplete="new-password"
                required
                className="w-full h-10 rounded-lg border border-[var(--h)] bg-[var(--bg)] px-3 text-sm text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)] transition-colors"
              />
            </div>

            {error && (
              <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={
                isMutating ||
                !recoveryKey.trim() ||
                !newPassword ||
                !confirmNewPassword
              }
              className="w-full h-10 rounded-lg bg-[var(--p)] text-[var(--pt)] text-sm font-semibold flex items-center justify-center gap-2 transition-colors hover:opacity-90 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed mt-0.5"
            >
              {isMutating ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Recovering vault...</span>
                </>
              ) : (
                <>
                  <KeyRound size={15} />
                  <span>Recover &amp; Reset Password</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Destructive reset link */}
        <div className="mt-5 pt-4 border-t border-[var(--h)] flex items-center justify-between gap-2 text-[11.5px]">
          <span className="text-[var(--m)]">Lost both password and key?</span>
          <button
            type="button"
            onClick={() => {
              setResetConfirmText("");
              setResetModalOpen(true);
            }}
            className="text-red-600 dark:text-red-400 font-medium hover:underline transition-colors"
          >
            Reset vault
          </button>
        </div>
      </div>

      {/* Reset vault confirmation modal */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto styled-scrollbar">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-vault-title"
            className="w-full max-w-md rounded-2xl border border-[var(--h)] bg-[var(--surface-card)] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-center shrink-0 text-red-600 dark:text-red-400">
                <ShieldAlert size={18} />
              </div>
              <div className="min-w-0">
                <h3
                  id="reset-vault-title"
                  className="text-base font-semibold text-[var(--i)]"
                >
                  Permanently reset vault?
                </h3>
                <p className="text-xs text-[var(--m)] mt-1 leading-relaxed">
                  All {totalEncryptedCount} encrypted{" "}
                  {totalEncryptedCount === 1 ? "note" : "notes"} will be
                  permanently deleted and cannot be recovered. You can then
                  create a brand new vault.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-3 mb-4 flex items-start gap-2">
              <AlertTriangle
                size={14}
                className="text-red-600 dark:text-red-400 shrink-0 mt-0.5"
              />
              <p className="text-[11.5px] text-red-700 dark:text-red-300 leading-relaxed">
                This action is irreversible. Type{" "}
                <strong className="font-semibold">RESET</strong> below to
                confirm.
              </p>
            </div>

            <input
              type="text"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder="Type RESET to confirm"
              className="w-full h-9 rounded-lg border border-[var(--h)] bg-[var(--bg)] px-3 text-xs text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-red-500 mb-4"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                disabled={isMutating}
                className="h-9 px-3.5 rounded-lg border border-[var(--h)] bg-[var(--bg)] text-xs font-medium text-[var(--i)] hover:bg-[var(--s)] active:scale-[0.99] transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmReset()}
                disabled={isMutating || resetConfirmText.trim() !== "RESET"}
                className="h-9 px-3.5 rounded-lg bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-red-700 active:scale-[0.99] transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {isMutating ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Trash2 size={13} />
                )}
                <span>Delete All &amp; Reset</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
