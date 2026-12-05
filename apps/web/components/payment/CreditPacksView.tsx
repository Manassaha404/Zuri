"use client";

import { Sparkles, Check, Loader2, Coins } from "lucide-react";

export interface CreditPackItem {
  packId: string;
  key: string;
  name: string;
  amountPaise: number;
  credits: number;
}

interface CreditPacksViewProps {
  packs: CreditPackItem[];
  isLoadingPacks: boolean;
  purchasingPackId: string | null;
  checkoutError: string | null;
  isVerifying: boolean;
  user?: {
    name?: string;
    email?: string;
  };
  onBuyPack: (packId: string, user?: { name?: string; email?: string }) => void;
}

export function formatInr(amountPaise: number): string {
  return `₹${(amountPaise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: amountPaise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function CreditPacksView({
  packs,
  isLoadingPacks,
  purchasingPackId,
  checkoutError,
  isVerifying,
  user,
  onBuyPack,
}: CreditPacksViewProps) {
  return (
    <div className="space-y-4">
      {checkoutError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-500">
          {checkoutError}
        </div>
      )}

      {isLoadingPacks ? (
        <div className="flex items-center justify-center py-16 text-[var(--m)] gap-2 text-sm rounded-2xl border border-[var(--h)] bg-[var(--surface-card)]">
          <Loader2 size={16} className="animate-spin" />
          <span>Loading credit packs...</span>
        </div>
      ) : packs.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 p-12 rounded-2xl bg-[var(--surface-card)] border border-[var(--h)] text-center">
          <div className="w-11 h-11 rounded-xl bg-[var(--s)] border border-[var(--h)] flex items-center justify-center text-[var(--m)]">
            <Coins size={20} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--i)]">
              No credit packs available
            </h3>
            <p className="text-xs text-[var(--m)] mt-1">
              Check back later for available credit top-up packs.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {packs.map((pack, idx) => {
            const isPopular = pack.key === "pro" || idx === 1;
            const isBusy = purchasingPackId === pack.packId || isVerifying;
            const ratePer1k = (
              (pack.amountPaise / 100 / pack.credits) *
              1_000
            ).toFixed(2);

            return (
              <div
                key={pack.packId}
                className={`relative flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                  isPopular
                    ? "border-[#3b82f6] bg-[#3b82f6]/[0.04]"
                    : "border-[var(--h)] bg-[var(--surface-card)] hover:border-[var(--m)]/50"
                }`}
              >
                {isPopular && (
                  <span className="absolute -top-2.5 right-4 inline-flex items-center gap-1 rounded-full bg-[#3b82f6] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    <Sparkles size={10} />
                    Popular
                  </span>
                )}

                <div>
                  <p className="text-sm font-semibold text-[var(--i)]">
                    {pack.name}
                  </p>
                  <div className="mt-2.5 flex items-baseline gap-1">
                    <span className="text-3xl font-bold tracking-tight text-[var(--i)] tabular-nums">
                      {formatInr(pack.amountPaise)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-[#3b82f6]">
                    {pack.credits.toLocaleString()} credits
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--m)]">
                    ₹{ratePer1k} per 1K credits
                  </p>

                  <ul className="mt-4 space-y-2 text-xs text-[var(--b)]">
                    <li className="flex items-center gap-2">
                      <Check size={13} className="text-emerald-500 shrink-0" />
                      <span>Never expires</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={13} className="text-emerald-500 shrink-0" />
                      <span>Weighted by model &amp; tokens</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={Boolean(purchasingPackId) || isVerifying}
                  onClick={() => onBuyPack(pack.packId, user)}
                  className={`mt-5 w-full flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                    isPopular
                      ? "bg-[#3b82f6] text-white hover:bg-[#2563eb]"
                      : "bt p"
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
  );
}
