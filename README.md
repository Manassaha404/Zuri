# Zuri

**Zuri** is a full-stack AI chat assistant and intelligent productivity workspace built with Next.js, LangGraph, tRPC, Drizzle ORM, Inngest, Redis, Socket.IO, and a remote FastMCP server.

---

## Features

- **AI Chat Agent & Tooling**: LangGraph-powered assistant with real-time WebSocket token streaming, persistent user memory, web search, and 1,600+ third-party toolkit connectors with Human-in-the-Loop approval and OAuth connection interrupts.
- **Document & Video RAG**: Upload files or attach YouTube links for background chunking, timestamped transcript ingestion, and conversation-isolated vector search via Qdrant.
- **Remote FastMCP Server**: OAuth 2.1 (PKCE) authenticated MCP server (`apps/mcp`) exposing Zuri's first-party domain tools and structural prompts to external AI clients.
- **Notes & Documentation Workspace**: Hierarchical block-based editor (`Notebooks → Chapters → Pages → Blocks`) with fractional-index reordering, rich blocks (text, headings, lists, code, callouts, tables, bookmarks, page links, files), dual-stage atomic autosave, full-text search, trash lifecycle, and an infinite **Diagram Studio** canvas.
- **Habit Tracker & Daily Routines**: Boolean, numeric target, and negative clean habits with streak freeze protections and sequential routine stacks.
- **Personal Expenses & Debt Ledger**: Cash flow transactions, accounts, monthly category budgets, IOU debt ledger with partial repayments and settlements, bill splitting, and group debt simplification.
- **Deadlines & Schedules**: Commitment tracking with soft vs. hard deadlines, countdown urgency, offset reminders, recurrence rules, and custom categories.
- **Meetings Tracker**: Scheduled meetings, attendees, Markdown agendas and discussion notes, reminders, and action items convertible to tasks.
- **Tasks & Focus**: Shared projects (with auto-seeded Inbox), tasks (`todo` / `doing` / `done`), subtasks, priorities, tags, recurring rules, reminders, and a Pomodoro focus timer.
- **Projects & Kanban Boards**: Customizable columns with WIP limits, fractional-index cards, checklists, comments, sprints, milestones, and burndown charts.
- **Fitness & Nutrition**: Workouts, custom templates, training programs, step-based cardio, bodyweight skills, food logging, hydration, body metrics, recovery, injuries, and goals.
- **Shared Contacts & File Dock**: Centralized contacts directory across Projects and Expenses, plus a standalone File Dock with nestable folders, Cloudinary uploads, and in-app previews.
- **Credits & Billing**: Token-based credit system (`1 credit = 1 input + output token`) with Razorpay checkout, HMAC SHA-256 webhook verification, and an immutable credit ledger.

---

## Code Architecture

Zuri is a **Turborepo + pnpm** monorepo organized into four runtime apps and shared internal packages:

```text
├── apps/
│   ├── web/            # Next.js 16 (App Router, React 19, Tailwind CSS v4, Zustand)
│   ├── api/            # Express HTTP server (:3000) hosting tRPC, Inngest & webhooks
│   ├── mcp/            # Remote FastMCP server (:9000) with OAuth 2.1 (PKCE)
│   └── socket/         # Standalone Socket.IO server (:8080) backed by Redis Pub/Sub
└── packages/
    ├── database/       # PostgreSQL 16 + Drizzle ORM (table-per-file models & migrations)
    ├── services/       # Core business logic, LangGraph agent, RAG, Inngest & payment
    ├── trpc/           # tRPC v11 routers, Zod DTOs, context & error handling
    ├── redis/          # ioredis client, Pub/Sub, token passing & artifact caching
    ├── socket/         # Socket.IO room forwarding (agent:<id>, user:<id>)
    ├── error/          # Typed AppError class
    └── log/            # Shared structured logger
```

### Execution Flow

1. **Client (`apps/web`)**: Zustand stores (`apps/web/store/`) and domain hooks (`apps/web/hook/`) communicate with the backend via tRPC (`@tanstack/react-query`) and subscribe to real-time updates over Socket.IO.
2. **API & Background Jobs (`apps/api`, `packages/trpc`, `packages/services`)**: tRPC mutations persist state in PostgreSQL via Drizzle ORM and dispatch asynchronous agent jobs to **Inngest** (`run-chat-agent`, `resume-chat-agent`). Auth tokens are encrypted with AES-256-CBC in Redis with short TTLs so Inngest event payloads never carry credentials.
3. **Agent & Streaming (`packages/services/agent`, `apps/socket`)**: LangGraph executes multi-step reasoning, RAG retrieval, and parallel tool calls (including remote FastMCP tools). Token chunks, status updates, and Human-in-the-Loop interrupts are published to Redis (`redis:agent:status`) and forwarded by `apps/socket` to the client.

---

## Build & Run

### Prerequisites

- **Node.js** `>= 18` and **pnpm** `9.x`
- **PostgreSQL 16**, **Redis**, and **Qdrant**

### Commands

```bash
# Install dependencies
pnpm install

# Generate & apply database migrations
pnpm db:generate
pnpm db:migrate

# Initialize agent checkpoint/store tables
pnpm setup:agent-db

# Start all apps in development
pnpm dev

# Type-check all packages and apps
pnpm check-types

# Production build
pnpm build
```
