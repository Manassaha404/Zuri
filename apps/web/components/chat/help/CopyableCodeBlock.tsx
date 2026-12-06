"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyableCodeBlockProps {
  label?: string;
  value: string;
  badge?: string;
  multiline?: boolean;
}

export function CopyableCodeBlock({
  label,
  value,
  badge,
  multiline = false,
}: CopyableCodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard permissions are restricted
    }
  };

  return (
    <div className="rounded-xl border border-[var(--h)] bg-[var(--surface-card)] overflow-hidden">
      {(label || badge) && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--h)]/70">
          <div className="flex items-center gap-2 min-w-0">
            {label && (
              <span className="text-[11px] font-semibold text-[var(--i)] truncate">
                {label}
              </span>
            )}
            {badge && (
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/20 shrink-0">
                {badge}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)] transition-colors active:scale-[0.99] shrink-0"
            title="Copy to clipboard"
          >
            {copied ? (
              <>
                <Check size={12} className="text-emerald-500" />
                <span className="text-emerald-500">Copied</span>
              </>
            ) : (
              <>
                <Copy size={12} />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        {multiline ? (
          <pre className="w-full text-[11.5px] leading-relaxed font-mono text-[var(--i)] overflow-x-auto styled-scrollbar">
            <code>{value}</code>
          </pre>
        ) : (
          <code className="text-xs font-mono text-[var(--i)] truncate select-all">
            {value}
          </code>
        )}

        {!label && !badge && (
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)] transition-colors active:scale-[0.99] shrink-0"
            title="Copy to clipboard"
          >
            {copied ? (
              <Check size={13} className="text-emerald-500" />
            ) : (
              <Copy size={13} />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
