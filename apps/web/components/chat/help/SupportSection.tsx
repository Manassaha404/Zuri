"use client";

import { Mail, MessageSquare, Plug, ArrowRight } from "lucide-react";
import { CopyableCodeBlock } from "./CopyableCodeBlock";

interface SupportSectionProps {
  onOpenMcpGuide: () => void;
}

export function SupportSection({ onOpenMcpGuide }: SupportSectionProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-[var(--h)] bg-[var(--s)] p-4 flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-[var(--accent)]/10 text-[var(--accent)] grid place-items-center shrink-0 border border-[var(--accent)]/20">
          <Mail size={18} />
        </div>
        <div className="flex flex-col gap-1 min-w-0">
          <h3 className="text-sm font-semibold text-[var(--i)] tracking-tight">
            Need Help or Have Feedback?
          </h3>
          <p className="text-xs text-[var(--b)] leading-relaxed">
            Reach out to our team anytime for account issues, billing questions,
            or bug reports.
          </p>
        </div>
      </div>

      <CopyableCodeBlock label="Support Email" value="manassaha425@gmail.com" />

      <div className="rounded-xl border border-[var(--h)] bg-[var(--bg)] p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--i)]">
          <MessageSquare size={14} className="text-[var(--m)]" />
          <span>Quick Tips</span>
        </div>
        <ul className="flex flex-col gap-2 text-xs text-[var(--b)] leading-relaxed list-disc pl-4">
          <li>
            Use <strong className="text-[var(--i)]">Connectors</strong> in the
            sidebar to link external toolkits directly to Zuri Chat.
          </li>
          <li>
            Use <strong className="text-[var(--i)]">Memory</strong> to manage
            persistent identity, preferences, and directives across chats.
          </li>
          <li>
            Connect external AI assistants to your Zuri data using the{" "}
            <strong className="text-[var(--i)]">Zuri MCP Server</strong>.
          </li>
        </ul>

        <button
          type="button"
          onClick={onOpenMcpGuide}
          className="bt p mt-1 w-full sm:w-auto self-start px-3.5 py-2 text-xs font-semibold flex items-center gap-2 transition-colors active:scale-[0.99]"
        >
          <Plug size={14} />
          <span>Open Zuri MCP Connection Guide</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
}
