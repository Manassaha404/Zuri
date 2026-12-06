"use client";

import { useEffect, useState } from "react";
import { CreditCard, FileText, ShieldCheck } from "lucide-react";

export type PolicyTab = "terms" | "privacy" | "refund";

interface TermsContentProps {
  initialTab?: PolicyTab;
  scrollableBodyClassName?: string;
}

export function TermsContent({
  initialTab = "terms",
  scrollableBodyClassName = "",
}: TermsContentProps) {
  const [activeTab, setActiveTab] = useState<PolicyTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Tab Bar */}
      <div className="px-5 pt-3 pb-2 border-b border-[var(--h)]/60 flex items-center overflow-x-auto no-scrollbar">
        <div className="nav-pill-group flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("terms")}
            className={`nav-pill-item flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "terms"
                ? "bg-[var(--p)] text-[var(--pt)] shadow-2xs"
                : "text-[var(--m)] hover:text-[var(--i)]"
            }`}
          >
            <FileText size={13} />
            <span>Terms &amp; Conditions</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("privacy")}
            className={`nav-pill-item flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "privacy"
                ? "bg-[var(--p)] text-[var(--pt)] shadow-2xs"
                : "text-[var(--m)] hover:text-[var(--i)]"
            }`}
          >
            <ShieldCheck size={13} />
            <span>Privacy &amp; Google Data</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("refund")}
            className={`nav-pill-item flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "refund"
                ? "bg-[var(--p)] text-[var(--pt)] shadow-2xs"
                : "text-[var(--m)] hover:text-[var(--i)]"
            }`}
          >
            <CreditCard size={13} />
            <span>Refund &amp; Razorpay Billing</span>
          </button>
        </div>
      </div>

      {/* Policy Body */}
      <div
        className={`p-5 text-xs text-[var(--b)] leading-relaxed flex flex-col gap-4 ${scrollableBodyClassName}`}
      >
        {activeTab === "terms" && (
          <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-[var(--i)]">
                1. Acceptance of Terms
              </h3>
              <p>
                By accessing or using Zuri (&ldquo;the Service&rdquo;),
                including its AI chat assistant, workspace tools (Notes, Habits,
                Expenses, Deadlines, Meetings, Tasks, Projects, Fitness,
                Contacts, and File Dock), and Model Context Protocol (MCP)
                endpoints, you agree to be bound by these Terms &amp;
                Conditions. If you do not agree, please discontinue use of the
                Service.
              </p>
            </section>

            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-[var(--i)]">
                2. Eligibility &amp; Account Security
              </h3>
              <p>
                You must provide accurate registration details (including via
                Google Sign-In or email authentication) and maintain the
                confidentiality of your account credentials. You are responsible
                for all activity occurring under your account, including actions
                authorized through third-party toolkit connectors and OAuth 2.1
                MCP clients.
              </p>
            </section>

            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-[var(--i)]">
                3. Acceptable Use &amp; AI Outputs
              </h3>
              <p>
                You agree not to misuse the Service, attempt unauthorized
                access, automate abusive traffic, or upload unlawful content.
                AI-generated responses and automated tool actions are provided
                for productivity assistance; you remain responsible for
                reviewing and approving sensitive actions before execution.
              </p>
            </section>

            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-[var(--i)]">
                4. Credits, Payments &amp; Service Availability
              </h3>
              <p>
                AI usage is metered on a token-based credit system (1 credit
                equals 1 input and output token). Credit packs are purchased in
                advance via Razorpay. Zuri may update features, credit pricing,
                or rate limits with reasonable notice.
              </p>
            </section>

            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-[var(--i)]">
                5. Contact &amp; Grievance Redressal
              </h3>
              <p>
                For questions regarding these Terms, account verification, or
                billing support, contact us at{" "}
                <a
                  href="mailto:manassaha425@gmail.com"
                  className="text-[var(--accent)] hover:underline font-medium"
                >
                  manassaha425@gmail.com
                </a>
                .
              </p>
            </section>
          </div>
        )}

        {activeTab === "privacy" && (
          <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-[var(--i)]">
                1. Information We Collect
              </h3>
              <p>
                We collect account profile information (name, email address, and
                profile avatar), workspace data you create (notes, tasks,
                habits, expenses, files, and chat history), and payment
                transaction metadata required to credit your account.
              </p>
            </section>

            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-[var(--i)]">
                2. Google OAuth &amp; API Services User Data Policy
              </h3>
              <p>
                When you sign in with Google or connect Google Workspace
                toolkits (such as Gmail, Google Calendar, Google Drive, Docs, or
                Sheets) through Zuri Connectors, Zuri accesses only the scopes
                you explicitly authorize.
              </p>
              <ul className="list-disc pl-4 flex flex-col gap-1">
                <li>
                  <strong className="text-[var(--i)]">Limited Use:</strong>{" "}
                  Zuri&apos;s use and transfer of information received from
                  Google APIs adheres to the Google API Services User Data
                  Policy, including the Limited Use requirements.
                </li>
                <li>
                  <strong className="text-[var(--i)]">
                    No Advertising or Sale:
                  </strong>{" "}
                  Google user data is never sold, shared with data brokers, or
                  used for advertising or training generalized AI models.
                </li>
                <li>
                  <strong className="text-[var(--i)]">
                    Token Security &amp; Revocation:
                  </strong>{" "}
                  OAuth tokens are encrypted at rest and passed securely via
                  short-lived encrypted sessions. You may disconnect any toolkit
                  or revoke access at any time from Connectors or your Google
                  Account permissions.
                </li>
              </ul>
            </section>

            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-[var(--i)]">
                3. Data Storage, Retention &amp; Deletion
              </h3>
              <p>
                Workspace records are stored in PostgreSQL, vector embeddings
                are isolated per conversation in Qdrant, and uploaded assets are
                hosted via Cloudinary. You may delete conversations, notes,
                memories, or request full account deletion by emailing{" "}
                <a
                  href="mailto:manassaha425@gmail.com"
                  className="text-[var(--accent)] hover:underline font-medium"
                >
                  manassaha425@gmail.com
                </a>
                .
              </p>
            </section>
          </div>
        )}

        {activeTab === "refund" && (
          <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-[var(--i)]">
                1. Payment Processing via Razorpay
              </h3>
              <p>
                All credit pack purchases are processed securely through{" "}
                <strong className="text-[var(--i)]">Razorpay</strong>{" "}
                (supporting UPI, credit/debit cards, net banking, and wallets).
                Every transaction is verified using HMAC SHA-256 cryptographic
                signatures and recorded in an immutable credit ledger before
                credits are added to your balance.
              </p>
            </section>

            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-[var(--i)]">
                2. Cancellation &amp; Refund Policy
              </h3>
              <ul className="list-disc pl-4 flex flex-col gap-1">
                <li>
                  <strong className="text-[var(--i)]">Digital Credits:</strong>{" "}
                  Purchased AI credits are digital consumables delivered
                  immediately upon payment confirmation. Credits that have
                  already been consumed are non-refundable.
                </li>
                <li>
                  <strong className="text-[var(--i)]">
                    Unused Credit Packs:
                  </strong>{" "}
                  If you purchased a credit pack by mistake and zero credits
                  from that order have been used, you may request a full refund
                  within 7 days of purchase.
                </li>
                <li>
                  <strong className="text-[var(--i)]">
                    Failed or Duplicate Charges:
                  </strong>{" "}
                  If an amount was debited due to a network interruption or
                  duplicate charge without credits being issued, it will be
                  automatically reversed or refunded in full upon verification.
                </li>
              </ul>
            </section>

            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-[var(--i)]">
                3. Refund Processing Timeline
              </h3>
              <p>
                Approved refunds are initiated to the original payment method
                via Razorpay within 2 business days and typically reflect in
                your bank or card statement within 5&ndash;7 business days. To
                initiate a refund or report a billing discrepancy, email{" "}
                <a
                  href="mailto:manassaha425@gmail.com"
                  className="text-[var(--accent)] hover:underline font-medium"
                >
                  manassaha425@gmail.com
                </a>{" "}
                with your Razorpay Order ID or Payment ID.
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
