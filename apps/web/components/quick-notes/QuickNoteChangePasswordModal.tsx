"use client";

import { useState, useMemo, useEffect } from "react";
import { Eye, EyeOff, KeyRound, Loader2, X } from "lucide-react";
import { evaluatePasswordStrength } from "@/lib/quickNoteCrypto";

interface QuickNoteChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChangePassword: (newPassword: string) => Promise<void>;
  isMutating: boolean;
}

const STRENGTH_BAR_CLASSES: Record<number, string> = {
  0: "bg-[var(--h)]",
  1: "bg-red-500",
  2: "bg-amber-500",
  3: "bg-sky-500",
  4: "bg-emerald-500",
};

export function QuickNoteChangePasswordModal({
  isOpen,
  onClose,
  onChangePassword,
  isMutating,
}: QuickNoteChangePasswordModalProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setNewPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setError(null);
    }
  }, [isOpen]);

  const strength = useMemo(
    () => evaluatePasswordStrength(newPassword),
    [newPassword],
  );
  const clampedScore = Math.max(0, Math.min(4, strength.score));
  const barColor = STRENGTH_BAR_CLASSES[clampedScore] ?? "bg-[var(--h)]";

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError("New vault password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      await onChangePassword(newPassword);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to change vault password.",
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
        aria-labelledby="change-vault-password-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[var(--h)] bg-[var(--surface-card)] shadow-[0_1px_3px_rgba(0,0,0,0.08)] overflow-hidden my-auto"
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--h)]">
          <div className="flex items-center gap-2 min-w-0">
            <KeyRound size={15} className="text-[#0ea5e9] shrink-0" />
            <h2
              id="change-vault-password-title"
              className="text-base font-semibold tracking-[-0.02em] text-[var(--i)] truncate"
            >
              Change vault password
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

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-4 p-5"
        >
          <p className="text-xs text-[var(--m)] leading-relaxed">
            Your encryption key will be re-wrapped with the new password. Your
            existing encrypted notes remain untouched and your recovery key
            stays valid.
          </p>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="change-new-password"
              className="text-xs font-medium text-[var(--i)]"
            >
              New vault password
            </label>
            <div className="relative">
              <input
                id="change-new-password"
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="At least 8 characters"
                autoComplete="new-password"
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

            {newPassword.length > 0 && (
              <div className="mt-1 flex flex-col gap-1.5">
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={`h-1.5 rounded-full transition-colors ${
                        clampedScore >= step ? barColor : "bg-[var(--h)]"
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--m)]">Password strength</span>
                  <span className="font-medium text-[var(--i)]">
                    {strength.label}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="change-confirm-password"
              className="text-xs font-medium text-[var(--i)]"
            >
              Confirm new password
            </label>
            <input
              id="change-confirm-password"
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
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

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--h)]">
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
              disabled={isMutating || !newPassword || !confirmPassword}
              className="h-9 px-4 rounded-lg bg-[var(--p)] text-[var(--pt)] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 active:scale-[0.99] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isMutating ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
