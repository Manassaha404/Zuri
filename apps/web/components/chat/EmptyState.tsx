"use client";

import { useEffect, useState } from "react";
import { ZuriAvatar } from "@/components/ui/avatar-logo/ZuriAvatar";
import type { SidebarFeatureId } from "./Sidebar";
import { DashboardSummaryGrid } from "./dashboard/DashboardSummaryGrid";
import { formatHeaderDate, getTimeGreeting } from "./dashboard/greetingUtils";

interface EmptyStateProps {
  onSetInput: (value: string) => void;
  onFocusTextarea: () => void;
  userName?: string;
  onSelectFeature?: (feature: SidebarFeatureId | null) => void;
}

export function EmptyState({
  onSetInput,
  onFocusTextarea,
  userName = "alex",
  onSelectFeature,
}: EmptyStateProps) {
  const [greeting, setGreeting] = useState("Hello");
  const [dateLabel, setDateLabel] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setGreeting(getTimeGreeting(now));
      setDateLabel(formatHeaderDate(now));
    };

    updateClock();
    const timer = setInterval(updateClock, 60_000);
    return () => clearInterval(timer);
  }, []);

  const handleAskZuri = (prompt: string) => {
    onSetInput(prompt);
    onFocusTextarea();
  };

  return (
    <div className="flex-1 min-h-0 w-full overflow-y-auto styled-scrollbar px-2 sm:px-4">
      <div className="min-h-full flex flex-col justify-center gap-3 py-3 max-w-4xl mx-auto">
        {/* Dynamic Greeting Hero */}
        <div className="flex flex-col items-center justify-center text-center gap-2">
          <ZuriAvatar size={96} defaultAnimation="idle" ariaLabel="Zuri AI" />
          <div className="flex flex-col items-center gap-1">
            {dateLabel && (
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--m)]">
                {dateLabel}
              </span>
            )}
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] leading-tight text-[var(--i)]">
              {greeting}, {userName}.
            </h1>
          </div>
        </div>

        {/* 2x2 Workspace Overview Grid */}
        <DashboardSummaryGrid
          onSelectFeature={onSelectFeature}
          onAskZuri={handleAskZuri}
        />
      </div>
    </div>
  );
}
