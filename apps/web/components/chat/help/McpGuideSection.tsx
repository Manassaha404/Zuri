"use client";

import { useState, useMemo } from "react";
import {
  BookOpen,
  CheckSquare,
  Dumbbell,
  Flame,
  Globe,
  Kanban,
  KeyRound,
  Plug,
  ShieldCheck,
  Terminal,
  Timer,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import { CopyableCodeBlock } from "./CopyableCodeBlock";

type ClientSetupTab = "oauth-client" | "json-config";

const MCP_CAPABILITIES = [
  {
    name: "Notes & Docs",
    description:
      "Read, create, and organize notebooks, chapters, pages, and blocks",
    icon: BookOpen,
    colorClass: "text-[#10b981]",
  },
  {
    name: "Habits & Routines",
    description:
      "Log daily check-ins, numeric targets, clean streaks, and routines",
    icon: Flame,
    colorClass: "text-[#f97316]",
  },
  {
    name: "Expenses & Ledger",
    description:
      "Track transactions, budgets, debts, repayments, and bill splits",
    icon: Wallet,
    colorClass: "text-[#10b981]",
  },
  {
    name: "Deadlines",
    description: "Manage due dates, countdowns, categories, and reminders",
    icon: Timer,
    colorClass: "text-[#3b82f6]",
  },
  {
    name: "Meetings",
    description: "Review agendas, notes, attendees, and convert action items",
    icon: Video,
    colorClass: "text-[#8b5cf6]",
  },
  {
    name: "Tasks & Focus",
    description: "Create, prioritize, and complete tasks and subtasks",
    icon: CheckSquare,
    colorClass: "text-[#10b981]",
  },
  {
    name: "Projects & Boards",
    description:
      "Manage Kanban columns, cards, checklists, sprints, and milestones",
    icon: Kanban,
    colorClass: "text-[#f59e0b]",
  },
  {
    name: "Contacts",
    description: "Look up and update shared personal and project contacts",
    icon: Users,
    colorClass: "text-[#ec4899]",
  },
  {
    name: "Fitness",
    description: "Log workouts, nutrition metrics, and training progress",
    icon: Dumbbell,
    colorClass: "text-[#3b82f6]",
  },
];

export function McpGuideSection() {
  const [setupTab, setSetupTab] = useState<ClientSetupTab>("oauth-client");

  const mcpBaseUrl = useMemo(() => {
    const envUrl = process.env.NEXT_PUBLIC_MCP_URL?.replace(/\/+$/, "");
    if (envUrl) return envUrl;
    if (
      typeof window !== "undefined" &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1"
    ) {
      return `${window.location.protocol}//mcp.${window.location.hostname}`;
    }
    return "http://localhost:9000";
  }, []);

  const streamableUrl = `${mcpBaseUrl}/mcp`;
  const sseUrl = `${mcpBaseUrl}/sse`;

  const jsonConfigSnippet = useMemo(
    () =>
      JSON.stringify(
        {
          mcpServers: {
            zuri: {
              type: "http",
              url: streamableUrl,
            },
          },
        },
        null,
        2,
      ),
    [streamableUrl],
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Intro Banner */}
      <div className="rounded-xl border border-[var(--h)] bg-[var(--s)] p-4 flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-[var(--accent)]/10 text-[var(--accent)] grid place-items-center shrink-0 border border-[var(--accent)]/20">
          <Plug size={18} />
        </div>
        <div className="flex flex-col gap-1 min-w-0">
          <h3 className="text-sm font-semibold text-[var(--i)] tracking-tight">
            Connect Zuri MCP to Any External LLM
          </h3>
          <p className="text-xs text-[var(--b)] leading-relaxed">
            Zuri exposes a multi-user Remote Model Context Protocol (MCP) server
            secured with OAuth 2.1 and PKCE. Connect your Zuri workspace to
            external AI assistants, desktop apps, or CLI agents so they can
            safely read and manage your notes, tasks, habits, and finances.
          </p>
        </div>
      </div>

      {/* Server Endpoints */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--m)]">
            1. Copy Your Zuri MCP Server URL
          </h4>
        </div>

        <CopyableCodeBlock
          label="Streamable HTTP Endpoint"
          badge="Recommended"
          value={streamableUrl}
        />

        <CopyableCodeBlock
          label="Legacy SSE Endpoint"
          badge="Fallback"
          value={sseUrl}
        />
      </div>

      {/* Client Connection Steps */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--m)]">
            2. Add Zuri to Your External AI Client
          </h4>

          <div className="nav-pill-group flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSetupTab("oauth-client")}
              className={`nav-pill-item flex items-center gap-1.5 transition-colors ${
                setupTab === "oauth-client"
                  ? "bg-[var(--p)] text-[var(--pt)] shadow-2xs"
                  : "text-[var(--m)] hover:text-[var(--i)]"
              }`}
            >
              <Globe size={12} />
              <span>Web &amp; Desktop Apps</span>
            </button>
            <button
              type="button"
              onClick={() => setSetupTab("json-config")}
              className={`nav-pill-item flex items-center gap-1.5 transition-colors ${
                setupTab === "json-config"
                  ? "bg-[var(--p)] text-[var(--pt)] shadow-2xs"
                  : "text-[var(--m)] hover:text-[var(--i)]"
              }`}
            >
              <Terminal size={12} />
              <span>JSON Config</span>
            </button>
          </div>
        </div>

        {setupTab === "oauth-client" ? (
          <ol className="flex flex-col gap-2.5 rounded-xl border border-[var(--h)] bg-[var(--s)]/60 p-4 text-xs text-[var(--b)]">
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[var(--p)] text-[var(--pt)] text-[11px] font-semibold grid place-items-center shrink-0">
                1
              </span>
              <span className="leading-relaxed">
                Open your external AI client&apos;s{" "}
                <strong className="text-[var(--i)]">
                  Settings &rarr; Connectors / MCP Servers
                </strong>{" "}
                panel and choose{" "}
                <strong className="text-[var(--i)]">
                  Add Remote MCP Server
                </strong>
                .
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[var(--p)] text-[var(--pt)] text-[11px] font-semibold grid place-items-center shrink-0">
                2
              </span>
              <span className="leading-relaxed">
                Paste the{" "}
                <strong className="text-[var(--i)]">Streamable HTTP</strong> URL
                above (use the SSE URL only if your client does not support
                Streamable HTTP yet).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[var(--p)] text-[var(--pt)] text-[11px] font-semibold grid place-items-center shrink-0">
                3
              </span>
              <span className="leading-relaxed">
                Leave Client ID / Secret blank &mdash; Zuri supports{" "}
                <strong className="text-[var(--i)]">
                  Dynamic Client Registration
                </strong>{" "}
                (RFC 7591) and OAuth discovery automatically.
              </span>
            </li>
          </ol>
        ) : (
          <div className="flex flex-col gap-2.5">
            <CopyableCodeBlock
              label="MCP Client Configuration (mcp.json)"
              badge="Streamable HTTP"
              value={jsonConfigSnippet}
              multiline
            />
            <p className="text-[11.5px] text-[var(--m)] leading-relaxed px-1">
              Add this entry to your local AI editor or CLI agent&apos;s MCP
              configuration file, then reload or trigger authentication when
              prompted.
            </p>
          </div>
        )}
      </div>

      {/* Step 3: Authorize */}
      <div className="flex flex-col gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--m)]">
          3. Sign In &amp; Authorize Access
        </h4>
        <div className="rounded-xl border border-[var(--h)] bg-[var(--surface-card)] p-3.5 flex items-start gap-3">
          <ShieldCheck size={18} className="text-emerald-500 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1 text-xs text-[var(--b)] leading-relaxed">
            <p>
              Your AI client will open Zuri&apos;s OAuth 2.1 consent page. Sign
              in with your Zuri email and password and click{" "}
              <strong className="text-[var(--i)]">Allow Access</strong>.
            </p>
            <p className="text-[11px] text-[var(--m)] flex items-center gap-1.5">
              <KeyRound size={12} className="shrink-0" />
              <span>
                Discovery metadata is served at{" "}
                <code className="font-mono text-[var(--i)]">
                  /.well-known/oauth-authorization-server
                </code>{" "}
                with PKCE (S256).
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Available Tools */}
      <div className="flex flex-col gap-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--m)]">
          Available Zuri MCP Tools &amp; Prompts
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {MCP_CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.name}
                className="rounded-xl border border-[var(--h)] bg-[var(--bg)] p-3 flex items-start gap-2.5"
              >
                <div className="w-7 h-7 rounded-lg bg-[var(--s)] border border-[var(--h)] grid place-items-center shrink-0">
                  <Icon size={14} className={cap.colorClass} />
                </div>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-xs font-semibold text-[var(--i)]">
                    {cap.name}
                  </span>
                  <span className="text-[11px] text-[var(--m)] leading-snug">
                    {cap.description}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
