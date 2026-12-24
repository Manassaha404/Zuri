"use client";

import { useState, useMemo } from "react";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { evaluatePasswordStrength } from "@/lib/quickNoteCrypto";

interface QuickNoteVaultSetupProps {
  onSetupVault: (password: string) => Promise<string | void>;
  isMutating: boolean;
}

const STRENGTH_BAR_CLASSES: Record<number, string> = {
  0: "bg-[var(--h)]",
  1: "bg-red-500",
  2: "bg-amber-500",
  3: "bg-sky-500",
  4: "bg-emerald-500",
};

export function QuickNoteVaultSetup({
  onSetupVault,
  isMutating,
}: QuickNoteVaultSetupProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = useMemo(
    () => evaluatePasswordStrength(password),
    [password],
  );
  const clampedScore = Math.max(0, Math.min(4, strength.score));
  const barColor = STRENGTH_BAR_CLASSES[clampedScore] ?? "bg-[var(--h)]";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Vault password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      await onSetupVault(password);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to initialize your encrypted vault.",
      );
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--h)] bg-[var(--surface-card)] p-6 sm:p-7 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        {/* Heading */}
        <div className="flex items-start gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl border border-[var(--h)] bg-[var(--bg)] flex items-center justify-center shrink-0 text-[var(--i)]">
            <ShieldCheck size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-[-0.025em] text-[var(--i)]">
              Create your encrypted vault
            </h2>
            <p className="text-xs text-[var(--m)] mt-1 leading-relaxed">
              Set a dedicated vault password to protect your Quick Notes with
              browser-side AES-256-GCM encryption.
            </p>
          </div>
        </div>

        {/* Security explanation */}
        <div className="rounded-xl border border-[var(--h)] bg-[var(--bg)] p-3.5 mb-5 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--i)]">
            <Lock size={13} className="text-[#0ea5e9] shrink-0" />
            <span>Zero-knowledge encryption in your browser</span>
          </div>
          <p className="text-[11.5px] text-[var(--m)] leading-relaxed">
            Titles, note content, and tags are encrypted locally with a fresh
            96-bit initialization vector (IV) on every save. Only ciphertext is
            stored on our servers.
          </p>
        </div>

        {/* Warning callout */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 mb-5 flex items-start gap-2.5">
          <AlertTriangle
            size={15}
            className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
          />
          <p className="text-[11.5px] text-amber-800 dark:text-amber-200 leading-relaxed">
            After setup, you will receive a one-time recovery key. If you lose
            both your vault password and recovery key, your notes cannot be
            recovered.
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="vault-setup-password"
              className="text-xs font-medium text-[var(--i)]"
            >
              Vault password
            </label>
            <div className="relative">
              <input
                id="vault-setup-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="At least 8 characters"
                autoComplete="new-password"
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

            {/* Strength meter */}
            {password.length > 0 && (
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
              htmlFor="vault-setup-confirm"
              className="text-xs font-medium text-[var(--i)]"
            >
              Confirm password
            </label>
            <div className="relative">
              <input
                id="vault-setup-confirm"
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Re-enter vault password"
                autoComplete="new-password"
                required
                className="w-full h-10 rounded-lg border border-[var(--h)] bg-[var(--bg)] pl-3 pr-10 text-sm text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)] transition-colors"
              >
                {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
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
            disabled={isMutating || !password || !confirmPassword}
            className="w-full h-10 rounded-lg bg-[var(--p)] text-[var(--pt)] text-sm font-semibold flex items-center justify-center gap-2 transition-colors hover:opacity-90 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed mt-1"
          >
            {isMutating ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Creating vault...</span>
              </>
            ) : (
              <>
                <KeyRound size={15} />
                <span>Create Encrypted Vault</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
