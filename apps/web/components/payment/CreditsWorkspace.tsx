"use client";

import { useState } from "react";
import { useInitUIStore } from "@/store/uiStore";
import { useCredits } from "@/hook/payment";
import { CreditsHeader, type CreditsTab } from "./CreditsHeader";
import { CreditPacksView } from "./CreditPacksView";
import { CreditsHistoryView } from "./CreditsHistoryView";

interface CreditsWorkspaceProps {
  user?: {
    name?: string;
    email?: string;
  };
}

export function CreditsWorkspace({ user }: CreditsWorkspaceProps) {
  useInitUIStore();
  const [activeTab, setActiveTab] = useState<CreditsTab>("packs");

  const {
    packs,
    isLoadingPacks,
    balance,
    ledger,
    orders,
    isLoadingSummary,
    purchasingPackId,
    checkoutError,
    isVerifying,
    buyPack,
  } = useCredits(true);

  return (
    <div className="min-h-screen w-full bg-[var(--bg)] text-[var(--b)] styled-scrollbar overflow-x-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6 w-full min-w-0">
        <CreditsHeader
          balance={balance}
          isLoadingSummary={isLoadingSummary}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        {/* Balance Summary Card */}
        <div className="rounded-2xl border border-[var(--h)] bg-[var(--surface-card)] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-[var(--m)]">
              Available Balance
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-bold text-[var(--i)] tabular-nums tracking-tight">
                {isLoadingSummary ? "..." : balance.toLocaleString()}
              </span>
              <span className="text-xs text-[var(--m)] font-medium">
                credits
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs">
            <div>
              <p className="text-[11px] text-[var(--m)]">Available Packs</p>
              <p className="font-semibold text-[var(--i)] tabular-nums mt-0.5">
                {isLoadingPacks ? "..." : packs.length}
              </p>
            </div>
            <div className="h-7 w-px bg-[var(--h)]" />
            <div>
              <p className="text-[11px] text-[var(--m)]">Recent Orders</p>
              <p className="font-semibold text-[var(--i)] tabular-nums mt-0.5">
                {isLoadingSummary ? "..." : orders.length}
              </p>
            </div>
          </div>
        </div>

        {/* Active Tab Content */}
        {activeTab === "packs" ? (
          <CreditPacksView
            packs={packs}
            isLoadingPacks={isLoadingPacks}
            purchasingPackId={purchasingPackId}
            checkoutError={checkoutError}
            isVerifying={isVerifying}
            user={user}
            onBuyPack={buyPack}
          />
        ) : (
          <CreditsHistoryView
            ledger={ledger}
            orders={orders}
            isLoadingSummary={isLoadingSummary}
          />
        )}
      </div>
    </div>
  );
}
