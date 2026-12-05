"use client";

import { Coins, ShoppingBag, History } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useUIStore } from "@/store/uiStore";

export type CreditsTab = "packs" | "history";

interface CreditsHeaderProps {
  balance: number;
  isLoadingSummary: boolean;
  activeTab: CreditsTab;
  onTabChange: (tab: CreditsTab) => void;
}

export function CreditsHeader({
  balance,
  isLoadingSummary,
  activeTab,
  onTabChange,
}: CreditsHeaderProps) {
  const { darkMode, toggleTheme } = useUIStore();

  const tabs: Array<{
    id: CreditsTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "packs",
      label: "Buy Packs",
      icon: <ShoppingBag size={14} />,
    },
    {
      id: "history",
      label: "Usage & Orders",
      icon: <History size={14} />,
    },
  ];

  return (
    <div className="flex flex-col gap-5 pb-4 border-b border-[var(--h)]">
      {/* Top Bar: Title, Balance Pill & Theme Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#3b82f6]/10 text-[#3b82f6] border border-[#3b82f6]/20 flex items-center justify-center shrink-0">
            <Coins size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--i)] truncate">
                AI Credits &amp; Billing
              </h1>
              <span className="badge-pill bg-[#3b82f6]/10 text-[#3b82f6] border-[#3b82f6]/25 font-semibold tabular-nums">
                {isLoadingSummary
                  ? "..."
                  : `${balance.toLocaleString()} credits`}
              </span>
            </div>
            <p className="text-xs text-[var(--m)] mt-0.5">
              Credits are billed by model &amp; token usage. Non-AI tools are
              always free.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle
            darkMode={darkMode}
            onToggle={toggleTheme}
            className="w-9 h-9 border border-[var(--h)] bg-[var(--s)] text-[var(--m)] hover:text-[var(--i)]"
            size={17}
          />
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center justify-between gap-3">
        <div className="nav-pill-group inline-flex items-center gap-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`nav-pill-item flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? "bg-[var(--p)] text-[var(--pt)] shadow-2xs"
                    : "text-[var(--m)] hover:text-[var(--i)]"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
