import type { Metadata } from "next";
import { Scale } from "lucide-react";
import { AuthLayout } from "@/components/auth/ui";
import { TermsBackButton } from "@/components/chat/TermsBackButton";
import { TermsContent, type PolicyTab } from "@/components/chat/TermsContent";

export const metadata: Metadata = {
  title: "Terms & Policies",
  description:
    "Terms & Conditions, Privacy & Google API User Data Policy, and Razorpay Refund & Billing Policy for Zuri.",
};

interface TermsPageProps {
  searchParams: Promise<{ tab?: string }>;
}

function resolveTab(tab?: string): PolicyTab {
  if (tab === "privacy" || tab === "refund") {
    return tab;
  }
  return "terms";
}

export default async function TermsPage({ searchParams }: TermsPageProps) {
  const params = await searchParams;
  const initialTab = resolveTab(params.tab);

  return (
    <AuthLayout showLegalLinks={false}>
      <div className="w-full max-w-3xl rounded-2xl border border-[var(--h)] bg-[var(--bg)] shadow-xs flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--h)] bg-[var(--s)]/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/10 text-[var(--accent)] grid place-items-center shrink-0 border border-[var(--accent)]/20">
              <Scale size={17} />
            </div>
            <div className="flex flex-col min-w-0">
              <h1 className="text-base font-semibold text-[var(--i)] tracking-tight truncate">
                Terms, Privacy &amp; Billing Policy
              </h1>
              <p className="text-[11px] text-[var(--m)] truncate">
                Last updated: December 6, 2026 &middot; Effective for Zuri Web
                &amp; MCP Services
              </p>
            </div>
          </div>

          <TermsBackButton />
        </div>

        <TermsContent initialTab={initialTab} />
      </div>
    </AuthLayout>
  );
}
