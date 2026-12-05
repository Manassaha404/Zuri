"use client";

import { useState } from "react";
import {
  Coins,
  X,
  Sparkles,
  Check,
  Loader2,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  ShoppingBag,
  Cpu,
} from "lucide-react";
import { useCredits } from "@/hook/payment";

interface CreditsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: {
    name?: string;
    email?: string;
  };
}

type CreditsTab = "packs" | "history";

function formatInr(amountPaise: number): string {
  return `₹${(amountPaise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: amountPaise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(date: string | Date): string {
  return new Date(date).toLocaleString("en-IN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CreditsModal({ isOpen, onClose, user }: CreditsModalProps) {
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
  } = useCredits(isOpen);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-[var(--h)] bg-[var(--bg)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--h)]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3b82f6]/10 text-[#3b82f6]">
              <Coins size={18} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--i)]">
                AI Credits & Billing
              </h2>
              <p className="text-xs text-[var(--m)]">
                Credits are billed by model &amp; token usage. Non-AI tools are
                always free.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close credits modal"
            className="p-1.5 rounded-lg text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Balance Banner */}
        <div className="px-5 py-4 bg-[var(--s)]/60 border-b border-[var(--h)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-[var(--m)]">
              Available Balance
            </p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-bold text-[var(--i)] tabular-nums">
                {isLoadingSummary ? "..." : balance.toLocaleString()}
              </span>
              <span className="text-xs text-[var(--m)] font-medium">
                credits
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-[var(--bg)] p-1 border border-[var(--h)]">
            <button
              type="button"
              onClick={() => setActiveTab("packs")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeTab === "packs"
                  ? "bg-[#3b82f6] text-white"
                  : "text-[var(--m)] hover:text-[var(--i)]"
              }`}
            >
              <ShoppingBag size={13} />
              <span>Buy Packs</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeTab === "history"
                  ? "bg-[#3b82f6] text-white"
                  : "text-[var(--m)] hover:text-[var(--i)]"
              }`}
            >
              <History size={13} />
              <span>Usage & Orders</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 styled-scrollbar">
          {activeTab === "packs" ? (
            <div className="space-y-4">
              {checkoutError && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-500">
                  {checkoutError}
                </div>
              )}
              {isLoadingPacks ? (
                <div className="flex items-center justify-center py-12 text-[var(--m)] gap-2 text-sm">
                  <Loader2 size={16} className="animate-spin" />
                  <span>Loading credit packs...</span>
                </div>
              ) : packs.length === 0 ? (
                <div className="text-center py-12 text-sm text-[var(--m)]">
                  No credit packs are currently available.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {packs.map((pack, idx) => {
                    const isPopular = pack.key === "pro" || idx === 1;
                    const isBusy =
                      purchasingPackId === pack.packId || isVerifying;
                    const ratePer1k = (
                      (pack.amountPaise / 100 / pack.credits) *
                      1_000
                    ).toFixed(2);

                    return (
                      <div
                        key={pack.packId}
                        className={`relative flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                          isPopular
                            ? "border-[#3b82f6] bg-[#3b82f6]/[0.04] shadow-sm"
                            : "border-[var(--h)] bg-[var(--s)]/40 hover:border-[var(--m)]/40"
                        }`}
                      >
                        {isPopular && (
                          <span className="absolute -top-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-[#3b82f6] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                            <Sparkles size={10} />
                            Popular
                          </span>
                        )}

                        <div>
                          <p className="text-sm font-semibold text-[var(--i)]">
                            {pack.name}
                          </p>
                          <div className="mt-2 flex items-baseline gap-1">
                            <span className="text-2xl font-bold text-[var(--i)]">
                              {formatInr(pack.amountPaise)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-medium text-[#3b82f6]">
                            {pack.credits.toLocaleString()} credits
                          </p>
                          <p className="mt-1 text-[11px] text-[var(--m)]">
                            ₹{ratePer1k} per 1K credits
                          </p>

                          <ul className="mt-3 space-y-1.5 text-[11px] text-[var(--m)]">
                            <li className="flex items-center gap-1.5">
                              <Check
                                size={12}
                                className="text-emerald-500 shrink-0"
                              />
                              <span>Never expires</span>
                            </li>
                            <li className="flex items-center gap-1.5">
                              <Check
                                size={12}
                                className="text-emerald-500 shrink-0"
                              />
                              <span>Weighted by model &amp; tokens</span>
                            </li>
                          </ul>
                        </div>

                        <button
                          type="button"
                          disabled={Boolean(purchasingPackId) || isVerifying}
                          onClick={() => buyPack(pack.packId, user)}
                          className={`mt-4 w-full flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                            isPopular
                              ? "bg-[#3b82f6] text-white hover:bg-[#2563eb]"
                              : "bg-[var(--i)] text-[var(--bg)] hover:opacity-90"
                          }`}
                        >
                          {isBusy ? (
                            <>
                              <Loader2 size={13} className="animate-spin" />
                              <span>Processing...</span>
                            </>
                          ) : (
                            <span>Buy Pack</span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Token Usage & Credit Ledger */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--m)] mb-2.5">
                  Credit Ledger (Token Usage & Top-ups)
                </h3>
                {isLoadingSummary ? (
                  <div className="flex items-center justify-center py-8 text-[var(--m)] gap-2 text-xs">
                    <Loader2 size={14} className="animate-spin" />
                    <span>Loading ledger...</span>
                  </div>
                ) : ledger.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--h)] py-8 text-center text-xs text-[var(--m)]">
                    No credit activity yet. Buy a pack to get started!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {ledger.map((entry) => {
                      const isPositive = entry.delta >= 0;
                      return (
                        <div
                          key={entry.ledgerId}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--h)] bg-[var(--s)]/30 px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                                isPositive
                                  ? "bg-emerald-500/10 text-emerald-500"
                                  : "bg-amber-500/10 text-amber-500"
                              }`}
                            >
                              {isPositive ? (
                                <ArrowDownLeft size={14} />
                              ) : (
                                <Cpu size={14} />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-[var(--i)] capitalize truncate">
                                {entry.reason === "usage"
                                  ? "AI Chat Token Usage"
                                  : entry.reason === "purchase"
                                    ? "Credit Pack Purchase"
                                    : entry.reason}
                              </p>
                              <p className="text-[11px] text-[var(--m)] truncate">
                                {entry.reason === "usage" &&
                                (entry.inputTokens !== null ||
                                  entry.outputTokens !== null)
                                  ? `In: ${(entry.inputTokens ?? 0).toLocaleString()} · Out: ${(entry.outputTokens ?? 0).toLocaleString()} · `
                                  : ""}
                                {formatDate(entry.createdAt)}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p
                              className={`text-xs font-semibold tabular-nums ${
                                isPositive
                                  ? "text-emerald-500"
                                  : "text-[var(--i)]"
                              }`}
                            >
                              {isPositive ? "+" : ""}
                              {entry.delta.toLocaleString()}
                            </p>
                            {entry.balanceAfter !== null && (
                              <p className="text-[10px] text-[var(--m)] tabular-nums">
                                Bal: {entry.balanceAfter.toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Recent Orders */}
              {orders.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--m)] mb-2.5">
                    Recent Orders
                  </h3>
                  <div className="space-y-2">
                    {orders.map((order) => (
                      <div
                        key={order.orderId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--h)] bg-[var(--s)]/20 px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ArrowUpRight
                            size={14}
                            className="text-[var(--m)] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[var(--i)] truncate">
                              {order.packName ?? "Credit Pack"} (
                              {order.credits.toLocaleString()} credits)
                            </p>
                            <p className="text-[11px] text-[var(--m)] truncate">
                              {formatInr(order.amountPaise)} ·{" "}
                              {formatDate(order.createdAt)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full ${
                            order.status === "paid"
                              ? "bg-emerald-500/10 text-emerald-500"
                              : order.status === "failed"
                                ? "bg-red-500/10 text-red-500"
                                : "bg-amber-500/10 text-amber-500"
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
