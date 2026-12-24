# Backend Agent Guidelines (`packages/*`, `apps/api`, `apps/socket`)

This document defines the architectural patterns, code style, backend standards, and workflows for AI coding agents modifying any backend package or service in this repository.

> [!IMPORTANT]
> **DOCUMENTATION MAINTENANCE**:
> Agents must update this `AGENTS.md` file whenever backend architecture, database schemas, tRPC routes, Redis channels, or Inngest background jobs change. Keep documentation concise and accurate.
>
> **PROHIBITION OF THIRD-PARTY BRAND NAMES (ZERO EXCEPTIONS)**:
> Agents must NEVER use third-party brand names (such as Notion, Eraser, Cal, Cal.com, Craft, etc.) anywhere in this project — including code, comments, documentation, UI strings, placeholders, file names, or variable identifiers. Always use generic terminology.

---

## 1. Architecture & Repository Map

```
├── apps/
│   ├── api/                  # Express HTTP server (:3000) hosting tRPC, Inngest & Auth
│   ├── mcp/                  # Remote FastMCP server (:9000) with OAuth 2.1 & tool definitions
│   └── socket/               # Standalone Socket.IO WebSocket server (:8080)
└── packages/
    ├── database/             # PostgreSQL schema (Drizzle ORM) & database migrations
    ├── error/                # Standard AppError class with typed error codes
    ├── logger/               # Shared structured logging utility
    ├── redis/                # Redis client and Pub/Sub connections (ioredis)
    ├── services/             # Core business logic layer (agent, auth, inngest, email, etc.)
    ├── socket/               # Socket.IO handlers and Redis event forwarding
    └── trpc/                 # tRPC procedures, context, middlewares, and routes
```

### Monorepo Workspaces & Package Names

- `@repo/database` (`packages/database`)
- `@repo/services` (`packages/services`)
- `@repo/trpc` (`packages/trpc`)
- `@repo/redis` (`packages/redis`)
- `@repo/socket` (`packages/socket`)
- `@repo/error` (`packages/error`)
- `@repo/logger` (`packages/logger`)

---

## 2. Core Backend Technologies

- **Runtime & Language**: Node.js, TypeScript (strict mode, zero type errors).
- **Database**: PostgreSQL 16 with Drizzle ORM (`pg` Pool driver).
- **Vector Database**: Qdrant (`@langchain/qdrant`) for RAG document chunk embedding and isolated similarity search.
- **API Protocol**: tRPC v11 with Express middleware adapter (`@trpc/server/adapters/express`).
- **Async Jobs**: Inngest (`inngest/index.ts`, `inngest.createFunction`) triggered by events.
- **Real-Time Communication**: Socket.IO (`apps/socket`) backed by Redis Pub/Sub (`@repo/redis/pubsub`).
- **AI Agent Engine**: LangGraph (`@langchain/langgraph`) with `PostgresSaver` checkpointing and LangSmith observability (`LANGSMITH_*` / `LANGCHAIN_*`).
- **Model Context Protocol (MCP)**: Remote FastMCP server (`apps/mcp`) with OAuth 2.1 authentication and `@langchain/mcp-adapters` for model tool/prompt bindings.

---

## 3. End-to-End Data & Execution Flow

```mermaid
sequenceDiagram
    participant Client as Frontend (apps/web)
    participant tRPC as tRPC Route (packages/trpc)
    participant DB as PostgreSQL (packages/database)
    participant Inngest as Inngest Worker (packages/services)
    participant Redis as Redis Pub/Sub (packages/redis)
    participant Socket as Socket Server (apps/socket)

    Client->>tRPC: trpc.agent.runChatAgent.mutate()
    tRPC->>DB: INSERT INTO conversations
    tRPC->>Inngest: inngest.send("run-chat-agent")
    tRPC-->>Client: { conversationId, message }

    Inngest->>Redis: PUBLISH redis:agent:status (status: running)
    Redis->>Socket: subscriber.on("message")
    Socket-->>Client: io.to("agent:<id>").emit("status", "running")

    loop Real-Time LLM Token Streaming
        Inngest->>Redis: PUBLISH redis:agent:status (topic: stream, { chunk })
        Redis->>Socket: subscriber.on("message")
        Socket-->>Client: io.to("agent:<id>").emit("stream", { chunk })
    end

    Inngest->>DB: UPDATE conversations SET title, updatedAt
    Inngest->>Redis: PUBLISH redis:agent:status (status: done, result)
    Redis->>Socket: subscriber.on("message")
    Socket-->>Client: io.to("agent:<id>").emit("status", "done")
```

---

## 4. How to Make Backend Changes

### A. Database Schema & Migration Workflow

- **Table-Per-File Isolation Standard (Zero Exceptions)**: Every database table schema must be defined in its own dedicated file under `packages/database/models/` (or within a domain subdirectory such as `packages/database/models/<domain>/<table-name>.ts`). Agents must **NEVER** combine multiple `pgTable` definitions into a single file. Every model file must exclusively define and export its `pgTable`, its inferred types (`$inferSelect`, `$inferInsert`), and any related table indexes, and be re-exported through `packages/database/models/index.ts`.

1. **Edit or create models** in `packages/database/models/<table-name>.ts` or `packages/database/models/<domain>/<table-name>.ts`.
2. **Export schemas** in `packages/database/models/index.ts` and `packages/database/schema.ts`.
3. **Generate migration SQL**:
   ```bash
   pnpm --filter @repo/database db:generate
   ```
4. **Apply migration to PostgreSQL**:
   ```bash
   pnpm --filter @repo/database db:migrate
   ```
5. **Always provide default values** for new non-null columns (e.g. `.default(false)`, `.defaultNow()`).
6. **MCP OAuth Schemas (`packages/database/models/mcp-oauth/`)**: Tables `oauth_clients`, `oauth_codes`, and `oauth_tokens` support RFC-compliant OAuth 2.1 client registration, authorization code grants with PKCE (`S256`), and refresh token management for the remote FastMCP server.
7. **Habit Tracker Schemas (`packages/database/models/habits/`)**: Tables `habits`, `habit_check_ins`, and `habit_streak_freezes` each defined in dedicated separate files to manage daily routines, numerical tracking, clean counters, and streak freeze protections.
8. **Personal Expenses & Debt Ledger Schemas (`packages/database/models/expenses/`)**: Tables `expense_categories`, `expense_accounts`, `monthly_budgets`, `transactions`, `debt_people`, `debt_entries`, `debt_repayments`, `expense_groups`, `expense_group_members`, `bill_splits`, `bill_split_items`, and `user_expense_settings` each defined in dedicated separate files under table-per-file standard to manage cash flow tracking, accounts, monthly budgets, debt ledger IOU balances, interest accrual, partial repayments, bill splitting, group expense simplifications, and persistent user preferred currency.
9. **Deadlines & Schedules Schemas (`packages/database/models/deadlines/`)**: Tables `deadlines`, `deadline_reminders`, and `deadline_categories` each defined in dedicated separate files under table-per-file standard to manage commitments, assignments, exams, projects, bills, custom categories with icons and color badges, soft target deadlines, countdown urgency, reminders at set offsets, and recurrence rules.
10. **Meetings Tracker Schemas (`packages/database/models/meetings/`)**: Tables `meetings`, `meeting_attendees`, `meeting_action_items`, and `meeting_reminders` each defined in dedicated separate files under table-per-file standard to manage scheduled meetings, types, tags, markdown agendas and discussion notes, attendees, action items with task conversion status, and reminder offsets.
11. **Contacts Schemas (`packages/database/models/contacts/`)**: Table `contacts` defined in its dedicated file to manage shared contacts (`name`, `email`, `phone`, `role`, `company`, `notes`, `avatarColor`) across Projects and Expense Tracker.
12. **Tasks Tracker Schemas (`packages/database/models/tasks/`)**: Tables `task_projects`, `tasks`, and `task_subtasks` each defined in dedicated separate files under table-per-file standard to manage shared projects, tasks (`todo` / `doing` / `done`), priorities, tags, recurring rules, reminders, time estimates, and subtasks.
13. **Projects & Kanban Boards Schemas (`packages/database/models/projects/`)**: Tables `board_columns`, `board_sprints`, `board_milestones`, `board_cards`, `board_card_checklists`, and `board_card_comments` each defined in dedicated separate files under table-per-file standard to manage Kanban columns with WIP limits, fractional-index card ordering, labels, checklists, comments, sprints, and milestones.
14. **Payment & Credits Schemas (`packages/database/models/payment/`)**: Tables `credit_packs`, `credit_orders`, and `credit_ledger` (plus `users.credits` with `credits_non_negative` check constraint) each defined in dedicated separate files under table-per-file standard to manage purchasable credit packs, Razorpay orders, and immutable credit/token ledger entries (`purchase`, `usage`, `refund`, `adjustment`).
15. **Quick Notes (End-to-End Encrypted Vault) Schemas (`packages/database/models/quick-notes/`)**: Tables `quick_note_vaults` and `quick_notes` each defined in dedicated separate files under table-per-file standard. Only ciphertext and fresh AES-256-GCM IVs are stored for titles, content, and tags, alongside PBKDF2-wrapped DEK envelopes for the vault password and one-time recovery key.
16. **Links Management Schemas (`packages/database/models/links/`)**: Tables `link_collections`, `link_tags`, `saved_links`, and `saved_link_tags` each defined in dedicated separate files under table-per-file standard to manage saved URLs, normalized canonical URLs (tracking parameters stripped for duplicate detection), auto-fetched metadata (`title`, `description`, `faviconUrl`, `previewImageUrl`), personal notes, and favorites.

### B. Service Layer Workflow (`packages/services/`)

- All business logic lives in `packages/services/<domain>/index.ts`.
- **Pure Instance Methods Only (Prohibition of Static Wrappers)**: Service classes must define standard instance methods only. Never create duplicate `static` proxy methods or `private static instance` wrappers on service classes.
- **Service Instantiation in tRPC**: Services must be instantiated and exported as shared instances in `packages/trpc/server/services/index.ts` (e.g. `export const noteService = new NoteService();`). tRPC procedures and consumers must import and call these instances directly (e.g. `noteService.getWorkspace(...)`).
- **OAuth 2.1 Server Service (`packages/services/mcp-oauth/`)**: `OAuthServerService` manages authorization server workflows for remote MCP access: client registration, PKCE verification (`code_challenge` / `code_verifier`), authorization code exchange, refresh token lifecycles, and session access token generation.
- **Habit Tracking & Routines Service (`packages/services/habits/`)**: `HabitService` manages complete habit tracking lifecycle: habit creation/updates, status transitions (pause, resume, archive), daily check-in toggles, numeric target progression, negative clean counters, streak freeze protections, and sequential habit stacking routines.
- **Personal Expenses & Debt Ledger Service (`packages/services/expenses/`)**: `ExpenseService` manages cash flow transactions, automated account balance deductions/credits, monthly category budgets, IOU debt ledger entries, partial repayments, full settlement zeroing, bill splitting, and group expense simplifications.
- **Deadline Tracking & Schedules Service (`packages/services/deadlines/`)**: `DeadlineService` manages commitments, assignments, exams, bills, project deliverables, soft vs. hard deadline comparisons, set offset reminders, completion toggles, and on-time analytics.
- **Meetings Tracker Service (`packages/services/meetings/`)**: `MeetingService` manages scheduled meetings, attendees, reminder offsets, markdown agendas/notes, and action items with task conversion status.
- **Contacts Service (`packages/services/contacts/`)**: `ContactService` manages shared user contacts (`getContacts`, `createContact`, `updateContact`, `deleteContact`).
- **Tasks Tracker Service (`packages/services/tasks/`)**: `TaskService` manages shared projects, tasks, and subtasks with automatic `Inbox` project seeding.
- **Project Board Service (`packages/services/projects/`)**: `ProjectBoardService` manages Kanban columns, WIP limits, fractional-index cards, checklists, comments, sprints, and milestones.
- **File Dock Service (`packages/services/file-dock/`)**: `FileDockService` manages standalone and user-owned file docks, nestable folders, and saved Cloudinary file records (`getWorkspace`, `createDock`, `renameDock`, `deleteDock`, `createFolder`, `renameFolder`, `moveFolder`, `deleteFolder`, `addFile`, `renameFile`, `moveFile`, `deleteFile`).
- **Payment & Credits Service (`packages/services/payment/`)**: `PaymentService` manages credit pack listing (with default pack seeding), Razorpay order creation (`createOrder`), HMAC SHA-256 signature verification and atomic balance crediting (`verifyPayment` & `handleWebhook` via `/webhook/razorpay` / `/api/webhook/razorpay`), failed order marking (`markOrderFailed`), credit gating (`assertHasCredits`), and atomic token-based usage deduction (`deductUsageCredits`, 1 credit = 1 input+output AI token, tracked via `TokenUsageCallbackHandler` in `packages/services/agent/tokenTracker.ts` and deducted in `AgentFunction`).
- **Quick Notes Service (`packages/services/quick-notes/`)**: `QuickNoteService` manages zero-knowledge encrypted vaults and quick note ciphertext envelopes (`getVault`, `setupVault`, `updatePasswordWrap`, `resetVault`, `listNotes`, `getNoteById`, `createNote`, `updateNote`, `deleteNote`). `updateNote` enforces server-side fresh IV defense-in-depth by rejecting reused `titleIv`, `contentIv`, or `tagsIv`.
- **Links Service (`packages/services/links/`)**: `LinkService` manages saved links, URL normalization & duplicate detection (`urlUtils.ts` stripping `utm_*`, `fbclid`, `gclid`, hashes, default ports, and trailing slashes), SSRF-safe HTML metadata auto-fetching with `cheerio` (`metadata.ts`), collections (folders), tags, personal notes, and favorites (`getWorkspace`, `listLinks`, `getLinkById`, `fetchMetadata`, `checkDuplicate`, `createLink`, `updateLink`, `refreshMetadata`, `toggleFavorite`, `deleteLink`, plus collection and tag CRUD).
- **Note Management & Flexible Hierarchy (`packages/services/notes/`)**: `NoteService` methods `createChapter` and `createPage` accept optional `notebookId` and `chapterId`, automatically defaulting to the active workspace container when omitted. `getBlocks` returns blocks ordered via natural alphanumeric sorting (`localeCompare` with `numeric: true`) and tie-breaks duplicate positions by creation timestamp (`createdAt`).
- Use `db` imported from `@repo/database`.
- Throw `AppError` from `@repo/error` for predictable application errors.
- Never write raw SQL where Drizzle query builder methods exist, except for external checkpoint/vector tables using `sql`.

### C. tRPC Route Workflow (`packages/trpc/`)

1. **Define DTO schema** in `packages/trpc/server/routes/<domain>/model.ts` with Zod:
   ```typescript
   export const updateItemDto = z.object({
     id: z.string().uuid(),
     name: z.string().trim().min(1),
   });
   export type updateItemDtoType = z.infer<typeof updateItemDto>;
   ```
2. **Add procedure** in `packages/trpc/server/routes/<domain>/route.ts`:
   - Use `protectedProcedure` for authenticated actions (`ctx.user.id`).
   - Use `publicProcedure` for unauthenticated endpoints.
   - Always wrap execution in `try / catch` and call `handleRouteError(error)`.
   - Agent procedures: `getUserMemories`, `createUserMemory`, `updateUserMemory`, `deleteUserMemory`, `getAvailableToolkits`, `getToolkitCategories`, `getUserConnectedAccounts`, `initiateToolkitConnection`, `disconnectToolkit`, `checkToolkitConnectionStatus`, `refreshUserConnectedAccounts`, `resumeChatAgent`.
   - Notes procedures (`packages/trpc/server/routes/notes/`): `getWorkspace`, `getNotebooks`, `createNotebook`, `updateNotebook`, `archiveNotebook`, `restoreNotebook`, `deleteNotebookPermanently`, `reorderNotebook`, `getChapters`, `createChapter`, `updateChapter`, `toggleFavoriteChapter`, `archiveChapter`, `restoreChapter`, `deleteChapterPermanently`, `reorderChapter`, `getPages`, `getPageById`, `createPage`, `updatePage`, `togglePinPage`, `movePage`, `archivePage`, `restorePage`, `deletePagePermanently`, `reorderPage`, `getBlocks`, `createBlock`, `updateBlock`, `deleteBlock`, `autosavePage`, `getDiagram`, `saveDiagram`, `deleteDiagram`, `getChapterFileDock`, `addDockFile`, `deleteDockFile`, `createDockFolder`, `deleteDockFolder`, `searchNotes`, `getTrash`, `getLinkPreview`.
   - Habits procedures (`packages/trpc/server/routes/habits/`): `getWorkspace`, `getHabits`, `getHabitById`, `createHabit`, `updateHabit`, `archiveHabit`, `pauseHabit`, `resumeHabit`, `deleteHabit`, `toggleCheckIn`, `setNumericValue`, `resetCleanStreak`, `applyStreakFreeze`, `addCheckInNote`, `createHabitStack`, `reorderRoutineStack`, `deleteHabitStack`.
   - Expenses procedures (`packages/trpc/server/routes/expenses/`): `getWorkspace`, `addTransaction`, `deleteTransaction`, `addAccount`, `deleteAccount`, `setBudget`, `addPerson`, `deletePerson`, `addDebtEntry`, `addDebtRepayment`, `settlePersonDebts`, `deleteDebtEntry`, `addBillSplit`, `toggleSplitItemPaid`, `deleteBillSplit`, `addGroup`, `deleteGroup`.
   - Deadlines procedures (`packages/trpc/server/routes/deadlines/`): `getWorkspace`, `getDeadlineById`, `createDeadline`, `updateDeadline`, `toggleStatus`, `deleteDeadline`, `getCategories`, `addCategory`, `deleteCategory`.
   - Meetings procedures (`packages/trpc/server/routes/meetings/`): `getWorkspace`, `getMeetingById`, `createMeeting`, `updateMeeting`, `deleteMeeting`, `addActionItem`, `toggleActionItem`, `deleteActionItem`, `convertActionItemToTask`.
   - Contacts procedures (`packages/trpc/server/routes/contacts/`): `getContacts`, `createContact`, `updateContact`, `deleteContact`.
   - Tasks procedures (`packages/trpc/server/routes/tasks/`): `getWorkspace`, `createProject`, `updateProject`, `deleteProject`, `createTask`, `updateTask`, `deleteTask`, `addSubtask`, `toggleSubtask`, `deleteSubtask`.
   - Projects procedures (`packages/trpc/server/routes/projects/`): `getWorkspace`, `addColumn`, `updateColumn`, `deleteColumn`, `addCard`, `updateCard`, `moveCard`, `deleteCard`, `addChecklistItem`, `toggleChecklistItem`, `deleteChecklistItem`, `addComment`, `addSprint`, `deleteSprint`, `addMilestone`, `deleteMilestone`.
   - File Dock procedures (`packages/trpc/server/routes/file-dock/`): `getWorkspace`, `createDock`, `renameDock`, `deleteDock`, `createFolder`, `renameFolder`, `moveFolder`, `deleteFolder`, `addFile`, `renameFile`, `moveFile`, `deleteFile`.
   - Payment procedures (`packages/trpc/server/routes/payment/`): `getPacks`, `getCreditsSummary`, `createOrder`, `verifyPayment`, `markOrderFailed`.
   - Quick Notes procedures (`packages/trpc/server/routes/quick-notes/`): `getVault`, `setupVault`, `updatePasswordWrap`, `resetVault`, `listNotes`, `getNoteById`, `createNote`, `updateNote`, `deleteNote`.
   - Links procedures (`packages/trpc/server/routes/links/`): `getWorkspace`, `listLinks`, `getLinkById`, `fetchMetadata`, `checkDuplicate`, `createLink`, `updateLink`, `refreshMetadata`, `toggleFavorite`, `deleteLink`, `listCollections`, `createCollection`, `updateCollection`, `deleteCollection`, `listTags`, `createTag`, `updateTag`, `deleteTag`.
   - **Notes System & Atomic Autosave (`packages/services/notes/`)**: `NoteService` provides complete workspace hierarchy management (notebooks, chapters, pages, blocks, diagrams, and chapter file docks). `autosavePage` performs atomic debounced batch reconciliation of page title, summary, and blocks in a single operation. The frontend autosave strategy couples a 1.5s Idle Debounce (1-2s window) with a 6s Max-Wait Throttle (5-10s window) to safeguard continuous typing against browser crashes or network dropouts. When new users initialize `/notes`, `getWorkspace` automatically provisions a default starter notebook, chapter, and blank page. Chapter file docks link directly to `file_docks` and `file_dock_files` to manage Cloudinary attachments, provisioning `file_docks` records on-demand using the chapter name only when a file is uploaded (without folder scaffolding).
   - **User Toolkit Connections & 24h Redis Caching**: User accounts connected to third-party services are managed via `ToolService` (`composio.connectedAccounts`) and cached in Redis under `redis:composio:user_connections:${userId}` with a 24-hour TTL (`86400`s). Initiating a connection, deleting a connection, or detecting an active status change automatically invalidates this key to keep connections synchronized.
   - **Tool Catalog & Isolated Semantic Search Namespaces**: Tool definitions for each toolkit are synced into LangGraph's `PostgresStore` under the per-toolkit namespace `tool-catalog-${toolkit}` with text embeddings for fast, isolated semantic search. If a toolkit is missing from the Postgres store during tool selection or connection resolution, tools are fetched from Composio and automatically synced into the store for subsequent semantic search queries.
   - **Tool Output Scaling (Pointer / Artifact Store & Autonomous Distillation)**: Large tool responses (>6,000 characters) are cached in Redis with a 24-hour TTL under `redis:agent:artifact:${artifactId}` to prevent data loss. `processToolOutput` distills the output using a fast model (`gpt-4o-mini`) tailored to the user's active query turn, providing key identifiers, matching items, and an artifact reference. The agent can page or filter the raw data via the built-in `INSPECT_TOOL_ARTIFACT` tool. In addition, `sanitizeToolOutput` serves as an in-memory circuit breaker that compacts arrays and hard-caps output strings to 15,000 characters.
   - **Remote Server MCP Tools & Encrypted Redis Token Passing**: When invoking or resuming the chat agent (`runChatAgent`, `resumeChatAgent`), user authentication tokens (`accessToken`, `refreshToken`) are extracted from tRPC cookies, encrypted with AES-256-CBC via `@repo/services/utils/encryption`, and stored in Redis under `redis:agent:tokens:${conversationId}` with a 5-minute TTL (`300`s). Inngest background events carry zero tokens to prevent credential leaks in event logs. The remote FastMCP server (`apps/mcp/src/server.ts`) registers domain tools including full notes management tools from `@repo/services/agent/mcp/tools/note`, complete habit tracking and routines tools from `@repo/services/agent/mcp/tools/habit`, and full personal expense and debt ledger tools from `@repo/services/agent/mcp/tools/expense`, validated with strict Zod schemas for parameters and context session resolution, and the agent worker hydrates remote MCP tools using `MultiServerMCPClient` (`getMCPClient` / `getMCPServerTools` in `packages/services/agent/mcp/`) by decrypting the tokens, binding live tools to the model and `ToolNode`. Prompts, resources, and tool definitions from remote MCP servers are accessible on demand via introspection tools (`listPrompts`, `getPrompt`, `listResources`, `readResource`, `listTools`, `getTool`, `callTool` in `@repo/services/agent/tools/MCPTool`) bound to the agent in `llmCall`. Notes interactions enforce a mandatory protocol requiring the agent to call `get_mcp_prompt` (`notes_read_guidelines`, `notes_write_guidelines`, `notes_page_structure`) to retrieve structural schemas before executing read/write operations. Similarly, habits and routine interactions enforce calling `get_mcp_prompt` (`habits_guidelines`, `habits_tracking_guidelines`, `habits_routine_structure`) to retrieve domain guidelines for boolean, numeric, and negative clean habits, daily check-ins, monthly streak freezes, and sequential routine stacks. Expenses and ledger interactions enforce calling `get_mcp_prompt` (`expenses_guidelines`, `expenses_transaction_guidelines`, `expenses_debt_and_split_guidelines`) to retrieve domain guidelines for income/expense cash flows, account balance deductions, monthly category budgets, IOU debt ledger entries, partial repayments, full settlement zeroing, bill splitting, and group expense simplifications.
   - **Habit MCP Tools (`packages/services/agent/mcp/tools/habit.ts`)**: Built-in first-party MCP tools for habit tracking, daily check-ins, numeric targets, clean counter resets, streak freezes, and sequential routine stacks: `habits_get_workspace`, `habits_get_habits`, `habits_get_habit_by_id`, `habits_create_habit`, `habits_update_habit`, `habits_archive_habit`, `habits_pause_habit`, `habits_resume_habit`, `habits_delete_habit`, `habits_toggle_check_in`, `habits_set_numeric_value`, `habits_reset_clean_streak`, `habits_apply_streak_freeze`, `habits_add_check_in_note`, `habits_create_habit_stack`, `habits_reorder_routine_stack`, `habits_delete_habit_stack`.
   - **Expense MCP Tools (`packages/services/agent/mcp/tools/expense.ts`)**: Built-in first-party MCP tools for personal finance, transactions, budgets, debt ledger, bill splitting, and groups: `expenses_get_workspace`, `expenses_add_transaction`, `expenses_delete_transaction`, `expenses_add_category`, `expenses_delete_category`, `expenses_add_account`, `expenses_delete_account`, `expenses_set_budget`, `expenses_add_person`, `expenses_delete_person`, `expenses_add_debt_entry`, `expenses_add_debt_repayment`, `expenses_settle_person_debts`, `expenses_delete_debt_entry`, `expenses_add_bill_split`, `expenses_toggle_split_item_paid`, `expenses_delete_bill_split`, `expenses_add_group`, `expenses_delete_group`, `expenses_set_preferred_currency`.
   - **Deadline MCP Tools (`packages/services/agent/mcp/tools/deadline.ts`)**: Built-in first-party MCP tools for time-sensitive commitments, due dates, countdowns, reminders, recurrence, and categories: `deadlines_get_workspace`, `deadlines_get_deadline_by_id`, `deadlines_create_deadline`, `deadlines_update_deadline`, `deadlines_toggle_status`, `deadlines_delete_deadline`, `deadlines_get_categories`, `deadlines_add_category`, `deadlines_delete_category`.
   - **Meeting MCP Tools (`packages/services/agent/mcp/tools/meeting.ts`)**: Built-in first-party MCP tools for scheduled meetings, attendees, reminders, Markdown agendas/notes, and action items: `meetings_get_workspace`, `meetings_get_meeting_by_id`, `meetings_create_meeting`, `meetings_update_meeting`, `meetings_delete_meeting`, `meetings_add_action_item`, `meetings_toggle_action_item`, `meetings_delete_action_item`, `meetings_convert_action_item_to_task`.
   - **Project Board MCP Tools (`packages/services/agent/mcp/tools/project.ts`)**: Built-in first-party MCP tools for Kanban boards, columns, WIP limits, cards, checklists, comments, sprints, and milestones (with prompts `projects_guidelines`, `projects_card_guidelines` in `packages/services/agent/mcp/prompts/projects.ts`): `projects_get_workspace`, `projects_add_column`, `projects_update_column`, `projects_delete_column`, `projects_add_card`, `projects_update_card`, `projects_move_card`, `projects_delete_card`, `projects_add_checklist_item`, `projects_toggle_checklist_item`, `projects_delete_checklist_item`, `projects_add_comment`, `projects_add_sprint`, `projects_delete_sprint`, `projects_add_milestone`, `projects_delete_milestone`.
   - **Task MCP Tools (`packages/services/agent/mcp/tools/task.ts`)**: Built-in first-party MCP tools for shared projects, tasks, subtasks, recurrence, reminders, and time tracking (with prompts `tasks_guidelines`, `tasks_subtasks_and_planning_guidelines` in `packages/services/agent/mcp/prompts/tasks.ts`): `tasks_get_workspace`, `tasks_create_project`, `tasks_update_project`, `tasks_delete_project`, `tasks_create_task`, `tasks_update_task`, `tasks_delete_task`, `tasks_add_subtask`, `tasks_toggle_subtask`, `tasks_delete_subtask`.
   - **Contact MCP Tools (`packages/services/agent/mcp/tools/contact.ts`)**: Built-in first-party MCP tools for the shared contacts directory across Projects and Expenses (with prompt `contacts_guidelines` in `packages/services/agent/mcp/prompts/contacts.ts`): `contacts_get_contacts`, `contacts_create_contact`, `contacts_update_contact`, `contacts_delete_contact`.
   - **Fitness MCP Tools (`packages/services/agent/mcp/tools/fitness.ts`)**: Built-in first-party MCP tools for workouts, custom templates, exercises, training programs, step-based cardio with auto-calculation, bodyweight skills, nutrition, hydration, user body profile, body metrics, recovery, injuries, and fitness goals (with prompts `fitness_guidelines`, `fitness_workout_and_program_guidelines`, `fitness_nutrition_and_recovery_guidelines` in `packages/services/agent/mcp/prompts/fitness.ts`): `fitness_get_workspace`, `fitness_create_custom_exercise`, `fitness_save_workout_session`, `fitness_create_workout_template`, `fitness_update_workout_template`, `fitness_delete_workout_template`, `fitness_create_program`, `fitness_advance_program_week`, `fitness_delete_program`, `fitness_add_cardio_session`, `fitness_delete_cardio_session`, `fitness_upsert_user_profile`, `fitness_create_skill`, `fitness_advance_skill_stage`, `fitness_add_food`, `fitness_add_food_log`, `fitness_remove_food_log`, `fitness_add_saved_meal`, `fitness_set_nutrition_targets`, `fitness_add_water_ml`, `fitness_add_body_metric`, `fitness_save_recovery_log`, `fitness_add_injury`, `fitness_toggle_injury_status`, `fitness_add_goal`, `fitness_update_goal_progress`, `fitness_delete_goal`.
   - **Quick Notes MCP Tools (`packages/services/agent/mcp/tools/quickNote.ts`)**: Built-in first-party MCP tools for the zero-knowledge end-to-end encrypted Quick Notes vault (with prompt `quick_notes_guidelines` in `packages/services/agent/mcp/prompts/quickNotes.ts`): `quick_notes_get_vault_status`, `quick_notes_list_notes`, `quick_notes_get_note_by_id`, `quick_notes_create_note`, `quick_notes_update_note`, `quick_notes_delete_note`. Only ciphertext and fresh IVs are ever handled.
   - **Links MCP Tools (`packages/services/agent/mcp/tools/link.ts`)**: Built-in first-party MCP tools for link management (with prompt `links_guidelines` in `packages/services/agent/mcp/prompts/links.ts`): `links_get_workspace`, `links_list_links`, `links_get_link_by_id`, `links_fetch_metadata`, `links_check_duplicate`, `links_create_link`, `links_update_link`, `links_refresh_metadata`, `links_toggle_favorite`, `links_delete_link`, `links_list_collections`, `links_create_collection`, `links_update_collection`, `links_delete_collection`, `links_list_tags`, `links_create_tag`, `links_update_tag`, `links_delete_tag`.
   - **Zuri MCP Tools Graph Node & Parallel Multi-Tool Execution**: The main agent graph includes `fetch_zuri_mcp_tools` at initialization to populate `state.zuriMcpTools` and self-heal checkpoints if an earlier execution terminated before tool responses were recorded. Internal Zuri MCP tools (matching `notes_*`, `habits_*`, `expenses_*`, `deadlines_*`, `meetings_*`, `projects_*`, `tasks_*`, `contacts_*`, `fitness_*`, `quick_notes_*`, and `links_*`) and built-in safe tools (`INSPECT_TOOL_ARTIFACT`, `web_search` via `@tavily/core` in `packages/services/agent/tools/webSearchTool.ts`) bypass `riskCheck` approval checks (`needs: false`) to prevent unnecessary human confirmation interrupts. The LLM binds tools with `{ parallel_tool_calls: true }`, allowing the agent to emit and execute multiple tool calls simultaneously in `toolsNode` (`ToolNode` with `handleToolErrors: true` and parallel `processToolOutput`) for faster turn execution. If an MCP tool call fails to produce a response in `ToolNode`, `toolsNode` executes a direct fallback call against the remote FastMCP client. Graph execution runs with `recursionLimit: 150`, and `sanitizeMessageHistory` ensures every assistant `tool_calls` message is matched with corresponding `ToolMessage` instances before invoking LLM completions.
3. **Register routes** in `packages/trpc/server/routers/index.ts` under `serverRouter`.

### D. Inngest Background Jobs (`packages/services/inngest/`)

- Define functions using `inngest.createFunction` in `packages/services/inngest/`.
- Break execution into atomic, idempotent steps with `step.run("<step-id>", async () => ...)`.
- Emit updates to the frontend by publishing to Redis pub/sub (`publisher.publish("redis:agent:status", ...)`).
- **Document Ingestion & RAG**: If `fileUrls` are present in `run-chat-agent` event data, execute `step.run("ingest-documents")` to download and embed files or fetch YouTube video transcripts via `AgentService.ingestDocument` with `conversationId` and `userId` metadata before invoking `AgentService.chat` with `isFilesInclude: true`. Similarity search in `retrieve` filters chunks by `metadata.conversationId` to ensure conversation-isolated retrieval. When new files are attached in the active query turn, `crossFileComparisonJudge` determines if the query specifically refers to newly attached files or requires historical files; if not comparing, `retrieve` restricts the search to `metadata.source` matching the active turn's `targetFileUrls` to prevent previous files from contaminating the retrieval context. In `decideRag`, if the current query turn includes files, RAG is executed immediately and an optimized `ragQuery` is generated; if the query does not include files, the node checks if the conversation previously had files (via `state.messages` `additional_kwargs` and `redis:agent:conversation_has_files:${conversationId}`), executing `ragJudge` only when files exist in the conversation to evaluate requirement and generate `ragQuery`, bypassing it otherwise. When invoking `ragAgent` in `llmCall`, `state.ragQuery` is passed to power retrieval and context generation.
- **Uploaded Files Persistence**: `fileUrls` and `attachments` associated with each query turn are persisted in LangGraph's `PostgresSaver` checkpoints via `HumanMessage.additional_kwargs`. When loading conversations via `AgentService.getConversationMessages`, `fileUrls` and `attachments` are deserialized from checkpoints and returned with the corresponding user messages.
- **Human-in-the-Loop & Resume Execution**:
  - `runAgent` detects interrupts via LangGraph checkpoint inspection and publishes `{ status: "interrupted", interrupt }`.
  - `resumeAgent` listens to `"resume-chat-agent"` events (`conversationId`, `userId`, `resumeValue`), invoking `AgentService.resumeChat` with `Command({ resume: resumeValue })` and streaming chunks to Redis.
  - **Always-Allowed Tools Redis Caching**: When a user approves actions with an `"always"` verdict (in the `approve` node), the tool names are persisted in Redis under `redis:agent:allowed_tools:${userId}` (Redis Set). The `riskCheck` node queries this cache alongside `state.allowedTools` to automatically bypass approval for trusted actions across conversations.
- Export functions in `AgentFunction` array and ensure they are mounted in `inngestRouter`.

### E. Real-Time WebSockets (`packages/socket/` & `apps/socket/`)

- Redis channel contract: `redis:agent:status`.
- Message format:
  ```json
  {
    "jobId": "<conversationId>",
    "topic": "status" | "title" | "stream" | "progress" | "connection_success",
    "payload": { ... }
  }
  ```
- Clients join rooms matching `agent:${jobId}` via socket event `join:agent`, and user rooms `user:${userId}` via `join:user`.
- Handlers in `packages/socket/agentSocket.ts` forward Redis messages to `io.to("agent:" + jobId).emit(topic, payload)` and `io.to("user:" + payload.userId).emit(topic, payload)`.

### F. Composio Webhook (`apps/api`)

- Route: `/webhook/composio` and `/api/webhook/composio`.
- When an account connection status updates (`ACTIVE` / `CONNECTED`):
  1. Invalidates Redis cache `redis:composio:user_connections:${userId}`.
  2. Publishes `connection_success` topic to `redis:agent:status`.
  3. Checks `redis:agent:waiting_connection:${userId}`. If an agent is waiting, automatically triggers Inngest event `"resume-chat-agent"` with `{ status: "connected" }` to resume graph execution seamlessly.

---

## 5. Error Handling Standard

Always throw `AppError` from `@repo/error` in services:

```typescript
import { AppError } from "@repo/error";

// Example
if (!conversation) {
  throw new AppError("NOT_FOUND", "Conversation not found");
}
```

Supported `AppError` codes:

- `"BAD_REQUEST"`
- `"UNAUTHORIZED"`
- `"FORBIDDEN"`
- `"NOT_FOUND"`
- `"CONFLICT"`
- `"INTERNAL_SERVER_ERROR"`

`handleRouteError` in `packages/trpc/server/utils/error.ts` automatically converts `AppError` and Zod errors to native tRPC errors with corresponding HTTP status codes.

---

## 6. Code Style & Comment Standards

- **Comment Style**:
  - All comments must follow a clean, single-line format: `// <Comment>` (e.g. `// Hook`, `// Check nested result object`, `// Step 1: publish running status`).
  - No extra or verbose comments. Avoid decorative divider banners (`// ──── ... ────`) and multi-line JSDocs.
  - Do not comment self-explanatory lines of code.
- **Strict Typing**:
  - Avoid `any` whenever possible.
  - Validate and infer types using Zod schemas for all network inputs.
  - Run typechecks to verify zero compile errors:
    ```bash
    pnpm --filter @repo/services exec tsc --noEmit
    pnpm --filter @repo/trpc exec tsc --noEmit
    pnpm --filter @repo/database exec tsc --noEmit
    ```
- **Environment Variables**:
  - Always validate environment variables in each package's `env.ts` using Zod.
  - Never access `process.env` directly outside configuration/env files.
  - **LangSmith Tracing**: Set `LANGSMITH_TRACING=true`, `LANGSMITH_API_KEY`, and `LANGSMITH_PROJECT` in `apps/api/.env`. `packages/services/env.ts` automatically populates bidirectional `LANGCHAIN_*` aliases (`LANGCHAIN_TRACING_V2`, `LANGCHAIN_API_KEY`, `LANGCHAIN_PROJECT`) to ensure compatibility across all LangChain and LangGraph runtimes.
