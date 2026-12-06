"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ExternalLink, Scale, X } from "lucide-react";
import { TermsContent, type PolicyTab } from "./TermsContent";

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: PolicyTab;
}

export function TermsModal({
  isOpen,
  onClose,
  initialTab = "terms",
}: TermsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in-0 duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[86vh] rounded-2xl border border-[var(--h)] bg-[var(--bg)] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--h)] bg-[var(--s)]/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/10 text-[var(--accent)] grid place-items-center shrink-0 border border-[var(--accent)]/20">
              <Scale size={17} />
            </div>
            <div className="flex flex-col min-w-0">
              <h2
                id="terms-modal-title"
                className="text-base font-semibold text-[var(--i)] tracking-tight truncate"
              >
                Terms, Privacy &amp; Billing Policy
              </h2>
              <p className="text-[11px] text-[var(--m)] truncate">
                Last updated: December 6, 2026 &middot; Effective for Zuri Web
                &amp; MCP Services
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/terms"
              onClick={onClose}
              title="Open full page"
              aria-label="Open full page"
              className="ib w-8 h-8 flex items-center justify-center text-[var(--m)] hover:text-[var(--i)]"
            >
              <ExternalLink size={14} />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close terms modal"
              className="ib w-8 h-8 flex items-center justify-center text-[var(--m)] hover:text-[var(--i)]"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <TermsContent
          initialTab={initialTab}
          scrollableBodyClassName="flex-1 overflow-y-auto styled-scrollbar"
        />
      </div>
    </div>
  );
}
