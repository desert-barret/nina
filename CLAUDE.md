# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Backend (`backend/`)
```bash
npm run start:dev   # Development server with watch (port 4000)
npm run build       # Compile to dist/
npm run start       # Run compiled production build
npm run lint        # ESLint with auto-fix
```

### Frontend (`frontend/`)
```bash
npm run dev         # Vite dev server (port 3000)
npm run build       # Production build to dist/
npm run preview     # Preview production build
```

There are no test suites configured in either project.

## Architecture

**Nina** is a WhatsApp conversational AI platform with two fully independent projects that communicate only via HTTP:

```
[WhatsApp User] → Meta/YCloud → backend (NestJS API :4000) → MySQL
[Agent/Admin]   → frontend (Vue 3 SPA :3000) → backend
```

### Backend (`backend/src/modules/`) — 15 NestJS modules

The critical message processing pipeline:

1. **`webhooks`** — receives POST from Meta/YCloud, normalizes into `NormalizedMessage`, delegates to `MessagesService.processIncoming()`
2. **`messages`** — `processIncoming()` is the core orchestrator: finds/creates conversation, saves inbound message, then calls either `FlowEngineService` or `AiService` depending on conversation state
3. **`flows` + `flow-engine`** — visual flow execution. `FlowEngineService` walks nodes (`message`, `buttons`, `question`, `end`) and sends WhatsApp replies. Flows can be "knowledge flows" (MESSAGE/END only → fed to AI as context) or "interactive flows" (have BUTTONS/QUESTION nodes → AI triggers them by name)
4. **`ai`** — GPT-4o-mini for chat + Whisper for transcription. Uses OpenAI threads per conversation for persistent context. Knowledge base items are injected as system context
5. **`integrations`** — stores Meta/YCloud credentials per bot, used by webhooks and message sending

Other modules: `auth` (JWT, bcryptjs), `users`, `companies` (multi-tenant), `bots`, `conversations`, `knowledge-base`, `analytics`, `categories`, `media` (Firebase Storage), `firebase`.

**Multi-tenancy model:**
- `Company` → has many `Bot`s → has many `Conversation`s
- `CompanyUser` (junction) has role: `company_admin` | `agent`
- `BotPermission` restricts which bots an `agent` can access
- `isSuperAdmin` on `User` bypasses all company checks

**DB sync:** `SYNCHRONIZE=TRUE` in `.env` only for development — auto-syncs TypeORM entities to MySQL schema. Never in production.

### Frontend (`frontend/src/`)

- **`services/api.ts`** — single axios instance, all API calls grouped by domain (`authApi`, `botsApi`, `analyticsApi`, etc.). Axios interceptor handles 401 → redirect to login. `res.data` is unwrapped automatically.
- **`composables/useI18n.ts`** — custom i18n (no vue-i18n). Singleton `locale` ref persisted to localStorage. Two locales: `es` (default), `en`. Translation files in `locales/es.json` and `locales/en.json`.
- **`stores/auth.ts`** — Pinia store, JWT stored in localStorage, `fetchMe()` called on every `MainLayout` mount.
- **`composables/useTheme.ts`** — theme singleton (`light`/`dark`). Persisted in localStorage key `theme`. Sets `data-theme` on `<html>`. Initialized in `App.vue`. Toggle button in sidebar footer (sun/moon icon).
- **`layouts/MainLayout.vue`** — wraps all authenticated routes. Contains sidebar nav with collapse, mobile hamburger, language switcher, theme toggle, and logout.
- **`views/`** — one directory per feature. Each view is self-contained (its own API calls, state, styles).
- **`views/flows/`** — uses `@vue-flow/core` for the drag-and-drop visual flow editor.

**Frontend env vars:**
- `VITE_BACKEND_URL` — used by Vite proxy in dev (set to `http://localhost:4000`)
- `VITE_API_BASE_URL` — empty in dev (axios uses Vite proxy `/api`), full URL in production
- `VITE_FIREBASE_*` — Firebase Web SDK config for direct browser uploads to Storage

## Key Conventions

- **Naming:** `Company`, `CompanyUser`, `CompanyRole`, `Category` — use these exact entity names when adding code
- **API routes:** frontend `analyticsApi` method names mirror backend route patterns exactly (e.g. `getAgents` → `GET /analytics/:companyId/agents`)
- **Analytics queries:** all raw SQL in `analytics.service.ts` uses `?` positional params — order must match: `[companyId, ...dateParams, ...botFilter.params]`
- **Conversation statuses:** `active` | `waiting` | `closed`. Both `active` and `waiting` count as "open" for dashboard purposes
- **UTC dates:** TypeORM stores all timestamps in UTC. Use `new Date().toISOString().slice(0,10)` for "today" comparisons in raw SQL, never `CURDATE()`
- **Error messages:** always in English in backend, even in Spanish-language context
- **No hardcoded values** — use env vars (`ConfigService`) for all external config

## Frontend Design System

### Theme (dark/light mode)
- CSS variables defined in `frontend/src/assets/main.css` under `:root, [data-theme="light"]` and `[data-theme="dark"]`
- **Never hardcode colors** in Vue components — always use CSS variables
- SVG chart grid lines: `stroke="var(--chart-grid)"` · SVG text: `fill="var(--text)"` or `fill="var(--text-muted)"`

### Key CSS variables
| Purpose | Variable |
|---|---|
| Brand green | `--primary`, `--primary-dark`, `--primary-light`, `--primary-glow` |
| Backgrounds | `--bg`, `--bg-2`, `--bg-card`, `--bg-input` |
| Text | `--text`, `--text-secondary`, `--text-muted`, `--text-light` |
| Borders | `--border`, `--border-light` |
| Semantic | `--danger`, `--warning`, `--info`, `--success`, `--human-color` (+ `-light` variants) |
| Shadows | `--shadow-xs/sm/md/lg/xl` |
| Sidebar | `--sidebar-bg`, `--sidebar-text`, `--sidebar-item-active` |

### Global component classes (from `main.css`)
Buttons: `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-ghost`, `.btn-human`, `.btn-bot`, `.btn-sm`
Badges: `.badge`, `.badge-success/danger/info/warning/human/bot/neutral`
Layout: `.card`, `.modal`, `.modal-overlay`, `.field`, `.page`, `.page-header`, `.table`

### Dashboard/Analytics scoped classes
- `.kpi-card` — requires `style="--accent:#hex"` for left border color + radial glow
- `.panel`, `.panel-header`, `.panel-title`, `.panel-sub`, `.panel-badge`
- `.stbl`, `.stbl-badge`, `.sb-green/purple/gray/blue/teal/orange` — all have `[data-theme="dark"]` color overrides
- `.lb-pct-high` (green gradient), `.lb-pct-mid` (orange gradient) for leaderboard bars

### Views map
| Route | View |
|---|---|
| `/dashboard` | `views/dashboard/DashboardView.vue` |
| `/analytics/:appId` | `views/analytics/AnalyticsView.vue` |
| `/conversations` | `views/conversations/ConversationsView.vue` |
| `/conversations/:id` | `views/conversations/InboxView.vue` |
| `/bots` | `views/bots/BotsView.vue` |
| `/bots/:id` | `views/bots/BotDetailView.vue` |
| `/flows/:id` | `views/flows/FlowEditorView.vue` |
| `/settings/:botId` | `views/settings/AiSettingsView.vue` |
| `/knowledge/:botId` | `views/knowledge-base/KnowledgeBaseView.vue` |
| `/companies` | `views/companies/CompaniesView.vue` |
| `/categories` | `views/categories/CategoriesView.vue` |
| `/users` | `views/users/UsersView.vue` |
| `/profile` | `views/profile/ProfileView.vue` |
