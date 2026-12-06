"use client";

import { useEffect, useState } from "react";
import { HelpCircle, Plug, LifeBuoy, X } from "lucide-react";
import { McpGuideSection } from "./McpGuideSection";
import { SupportSection } from "./SupportSection";

type HelpTab = "mcp-guide" | "support";

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: HelpTab;
}

export function HelpModal({
  isOpen,
  onClose,
  initialTab = "mcp-guide",
}: HelpModalProps) {
  const [activeTab, setActiveTab] = useState<HelpTab>(initialTab);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
  }, [isOpen, initialTab]);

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
        aria-labelledby="help-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--h)] bg-[var(--s)]/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/10 text-[var(--accent)] grid place-items-center shrink-0 border border-[var(--accent)]/20">
              <HelpCircle size={17} />
            </div>
            <div className="flex flex-col min-w-0">
              <h2
                id="help-modal-title"
                className="text-base font-semibold text-[var(--i)] tracking-tight truncate"
              >
                Help &amp; MCP User Guide
              </h2>
              <p className="text-[11px] text-[var(--m)] truncate">
                Connect Zuri MCP to external LLMs or contact support
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close help modal"
            className="ib w-8 h-8 flex items-center justify-center text-[var(--m)] hover:text-[var(--i)] shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="px-5 pt-3 pb-2 border-b border-[var(--h)]/60 flex items-center">
          <div className="nav-pill-group flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("mcp-guide")}
              className={`nav-pill-item flex items-center gap-1.5 transition-colors ${
                activeTab === "mcp-guide"
                  ? "bg-[var(--p)] text-[var(--pt)] shadow-2xs"
                  : "text-[var(--m)] hover:text-[var(--i)]"
              }`}
            >
              <Plug size={13} />
              <span>Connect Zuri MCP</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("support")}
              className={`nav-pill-item flex items-center gap-1.5 transition-colors ${
                activeTab === "support"
                  ? "bg-[var(--p)] text-[var(--pt)] shadow-2xs"
                  : "text-[var(--m)] hover:text-[var(--i)]"
              }`}
            >
              <LifeBuoy size={13} />
              <span>Support &amp; Tips</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto styled-scrollbar p-5">
          {activeTab === "mcp-guide" ? (
            <McpGuideSection />
          ) : (
            <SupportSection onOpenMcpGuide={() => setActiveTab("mcp-guide")} />
          )}
        </div>
      </div>
    </div>
  );
}
