"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { downloadRecoveryKeyFile } from "@/lib/quickNoteCrypto";

interface QuickNoteRecoveryKeyModalProps {
  recoveryKey: string;
  onAcknowledge: () => void;
}

export function QuickNoteRecoveryKeyModal({
  recoveryKey,
  onAcknowledge,
}: QuickNoteRecoveryKeyModalProps) {
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(recoveryKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored when clipboard permission is unavailable
    }
  }

  function handleDownload() {
    downloadRecoveryKeyFile(recoveryKey);
    setDownloaded(true);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto styled-scrollbar">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recovery-key-heading"
        className="w-full max-w-lg rounded-2xl border border-[var(--h)] bg-[var(--surface-card)] p-6 sm:p-7 shadow-[0_1px_3px_rgba(0,0,0,0.08)] my-auto"
      >
        {/* Header */}
        <div className="flex items-start gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl border border-[var(--h)] bg-[var(--bg)] flex items-center justify-center shrink-0 text-[#0ea5e9]">
            <KeyRound size={20} />
          </div>
          <div className="min-w-0">
            <h2
              id="recovery-key-heading"
              className="text-lg font-semibold tracking-[-0.025em] text-[var(--i)]"
            >
              Save your recovery key
            </h2>
            <p className="text-xs text-[var(--m)] mt-1 leading-relaxed">
              Store this key in a safe place outside this browser. You can use
              it to reset your vault password if you ever forget it.
            </p>
          </div>
        </div>

        {/* One-time warning */}
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 mb-5 flex items-start gap-2.5">
          <AlertTriangle
            size={16}
            className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
          />
          <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
            This key is shown only once. If both it and your vault password are
            lost, your notes cannot be recovered.
          </p>
        </div>

        {/* Recovery key display */}
        <div className="rounded-xl border border-[var(--h)] bg-[var(--bg)] p-4 mb-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--m)] mb-2">
            One-time recovery key
          </p>
          <div className="rounded-lg border border-[var(--h)] bg-[var(--s)] px-3.5 py-3 overflow-x-auto styled-scrollbar">
            <code className="block font-mono text-sm font-medium text-[var(--i)] break-all select-all leading-relaxed tracking-wide">
              {recoveryKey}
            </code>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-3">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[var(--h)] bg-[var(--bg)] text-xs font-medium text-[var(--i)] hover:bg-[var(--s)] hover:border-[var(--m)] active:scale-[0.99] transition-colors"
            >
              {copied ? (
                <>
                  <Check size={14} className="text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={14} />
                  <span>Copy key</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[var(--h)] bg-[var(--bg)] text-xs font-medium text-[var(--i)] hover:bg-[var(--s)] hover:border-[var(--m)] active:scale-[0.99] transition-colors"
            >
              {downloaded ? (
                <>
                  <Check size={14} className="text-emerald-500" />
                  <span>Downloaded .txt</span>
                </>
              ) : (
                <>
                  <Download size={14} />
                  <span>Download .txt</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Acknowledgement checkbox */}
        <label className="flex items-start gap-3 rounded-xl border border-[var(--h)] bg-[var(--bg)] px-3.5 py-3 mb-5 cursor-pointer hover:bg-[var(--s)] transition-colors">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="checkbox-input mt-0.5 shrink-0 w-4 h-4 rounded accent-[var(--p)] border border-[var(--h)] bg-[var(--bg)] cursor-pointer"
          />
          <span className="text-xs font-medium text-[var(--i)] leading-relaxed">
            I have saved my recovery key somewhere safe
          </span>
        </label>

        {/* Continue button */}
        <button
          type="button"
          onClick={onAcknowledge}
          disabled={!confirmed}
          className="w-full h-10 rounded-lg bg-[var(--p)] text-[var(--pt)] text-sm font-semibold flex items-center justify-center gap-2 transition-colors hover:opacity-90 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <ShieldCheck size={15} />
          <span>Continue to Vault</span>
        </button>
      </div>
    </div>
  );
}
