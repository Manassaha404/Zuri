"use client";

import {
  ArrowDownLeft,
  ArrowUpRight,
  Cpu,
  Loader2,
  History,
} from "lucide-react";
import { formatInr } from "./CreditPacksView";

export interface CreditLedgerEntry {
  ledgerId: string;
  delta: number;
  balanceAfter: number | null;
  reason: string;
  inputTokens: number | null;
  outputTokens: number | null;
  createdAt: string | Date;
}

export interface CreditOrderItem {
  orderId: string;
  packName?: string | null;
  credits: number;
  amountPaise: number;
  status: string;
  createdAt: string | Date;
}

interface CreditsHistoryViewProps {
  ledger: CreditLedgerEntry[];
  orders: CreditOrderItem[];
  isLoadingSummary: boolean;
}

function formatDate(date: string | Date): string {
  return new Date(date).toLocaleString("en-IN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CreditsHistoryView({
  ledger,
  orders,
  isLoadingSummary,
}: CreditsHistoryViewProps) {
  return (
    <div className="space-y-6">
      {/* Token Usage & Credit Ledger */}
      <section className="rounded-2xl border border-[var(--h)] bg-[var(--surface-card)] p-5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--m)] mb-3">
          Credit Ledger (Token Usage &amp; Top-ups)
        </h2>
        {isLoadingSummary ? (
          <div className="flex items-center justify-center py-10 text-[var(--m)] gap-2 text-xs">
            <Loader2 size={14} className="animate-spin" />
            <span>Loading ledger...</span>
          </div>
        ) : ledger.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--h)] py-10 text-center">
            <History size={18} className="text-[var(--m)]" />
            <p className="text-xs text-[var(--m)]">
              No credit activity yet. Buy a pack to get started!
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {ledger.map((entry) => {
              const isPositive = entry.delta >= 0;
              return (
                <div
                  key={entry.ledgerId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--h)] bg-[var(--bg)] px-4 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isPositive
                          ? "bg-emerald-500/10 text-emerald-500"
                          : "bg-amber-500/10 text-amber-500"
                      }`}
                    >
                      {isPositive ? (
                        <ArrowDownLeft size={15} />
                      ) : (
                        <Cpu size={15} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--i)] capitalize truncate">
                        {entry.reason === "usage"
                          ? "AI Chat Token Usage"
                          : entry.reason === "purchase"
                            ? "Credit Pack Purchase"
                            : entry.reason}
                      </p>
                      <p className="text-[11px] text-[var(--m)] truncate mt-0.5">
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
                        isPositive ? "text-emerald-500" : "text-[var(--i)]"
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
      </section>

      {/* Recent Orders */}
      {orders.length > 0 && (
        <section className="rounded-2xl border border-[var(--h)] bg-[var(--surface-card)] p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--m)] mb-3">
            Recent Orders
          </h2>
          <div className="space-y-2">
            {orders.map((order) => (
              <div
                key={order.orderId}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--h)] bg-[var(--bg)] px-4 py-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--s)] text-[var(--m)]">
                    <ArrowUpRight size={15} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--i)] truncate">
                      {order.packName ?? "Credit Pack"} (
                      {order.credits.toLocaleString()} credits)
                    </p>
                    <p className="text-[11px] text-[var(--m)] truncate mt-0.5">
                      {formatInr(order.amountPaise)} ·{" "}
                      {formatDate(order.createdAt)}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[10px] uppercase font-semibold px-2.5 py-0.5 rounded-full ${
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
        </section>
      )}
    </div>
  );
}
