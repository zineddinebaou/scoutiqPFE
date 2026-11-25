# AGENTS.md — ScoutIQ Engineering Constitution

This file is the permanent engineering constitution for **ScoutIQ**. Every AI coding agent and contributor working in this repository MUST read and follow `AGENTS.md`, `PROJECT.md`, and `docs/DESIGN.md` before planning, generating, or modifying any code.

`PROJECT.md` is the authoritative product, architectural, i18n, and functional specification. `AGENTS.md` aligns 100% with `PROJECT.md`.

---

## 1. Project Summary & MVP Boundaries

### 1.1 What ScoutIQ Is
ScoutIQ is a **B2B multi-tenant Football Recruitment Intelligence SaaS platform** built for football clubs, sporting directors, head scouts, scouts, recruitment analysts, and data analysts. It centralizes player discovery, statistical analysis, peer-group comparison, shortlisting, scouting assignments, structured scouting reports, and recruitment pipeline tracking into a single club workspace.

ScoutIQ is **not** a football news site, betting app, or fan-oriented platform.

### 1.2 Core MVP Scope (`PROJECT.md` §26 & §27)
Build incrementally in strict phase order without skipping foundational layers:
1. **Foundation (`Phase 1`):** Monorepo (`apps/web`, `apps/api`, `packages/shared`), PostgreSQL, Docker & Docker Compose, Prisma setup, and base API structure.
2. **Workspace & Tenant Foundation (`Phase 2`):** Authentication, Users, Workspaces (Clubs), Workspace Memberships, initial Roles (`Club Admin`, `Sporting Director`, `Head Scout`, `Scout`, `Analyst`, `Viewer`), and strict backend tenant isolation (`workspace_id` / `club_id`).
3. **Subscriptions & Entitlements (`docs/BILLING_ARCHITECTURE.md`):** Annual-only commercial plans (`SCOUT`, `AGENT`, `CLUB_STARTER`, `CLUB_PRO`, `CLUB_ENTERPRISE`), workspace `Subscription` lifecycle, and `SubscriptionUsage` metering (`AI_REQUEST` monthly `YYYY-MM`, `SCOUTING_REPORT` & `DATA_EXPORT` annual `YYYY`), strictly separated from RBAC roles and enforced on the backend.
3. **Football Data Foundation (`Phase 3`):** Global football entities (Players, Clubs, Competitions, Seasons, Player Positions, Statistics, Data Sources) with provenance, update timestamps, sample-size tracking, and `SYNTHETIC` / `DEMO` flagging where applicable.
4. **Player Intelligence (`Phase 4`):** High-density analytical Player Database (search, pagination, sorting, multi-facet filtering) and tabbed Player Profiles (`Overview`, `Statistics`, `Scouting Reports`, `Observations`, `Recruitment History`) with explainable ratings and position-peer percentiles.
5. **Discovery & Comparison (`Phase 5`):** Advanced position/metric discovery and side-by-side Player Comparison (maximum 4 players initially, radar charts, peer percentiles, minutes/confidence context).
6. **Scouting Workspace (`Phase 6`):** Workspace-private Shortlists (`High`/`Medium`/`Low` priority), Scouting Assignments, Structured Scouting Reports, and Observations.
7. **Recruitment (`Phase 7`):** Configurable Recruitment Pipeline (`Identified`, `Initial Review`, `Scouting`, `Shortlisted`, `Contact`, `Negotiation`, `Signed`, `Rejected`) with Kanban and Table views plus activity history.
8. **Multilingual Architecture from Day 1 (`PROJECT.md` §29):** Full architectural support for **English (`en`, default, LTR)**, **French (`fr`, LTR)**, and **Arabic (`ar`, RTL)** using `next-intl`, structured translation dictionaries, and RTL-safe logical CSS—zero hardcoded visible UI text is permitted.

### 1.3 Strict Out-of-Scope / Post-MVP Deferrals
- **Do NOT prematurely introduce (`PROJECT.md` §5):** Redis, Microservices, Kubernetes, or complex distributed systems.
- **Do NOT implement the AI Assistant (`ai` module) early (`PROJECT.md` §19, §27):** AI features (`Phase 8`) MUST wait until the core player database, search, and recruitment workflows are functional and reliable.
- **Do NOT over-engineer custom RBAC builders (`PROJECT.md` §22)** before the foundational workspace membership and role model is complete.
- **Do NOT implement the entire application in a single operation (`PROJECT.md` §25).** Work incrementally, one task/module at a time, and confirm before advancing to the next major phase.

---

## 2. Strict Technology Stack Rules (`PROJECT.md` §5)

No stack substitutions or unapproved frameworks are permitted.

### 2.1 Frontend (`apps/web`)
- **Framework:** Next.js (App Router exclusively with `[locale]` segment routing)
- **Language:** TypeScript (`strict: true`)
- **Styling:** Tailwind CSS (using logical CSS properties for LTR/RTL support)
- **Component Primitives:** `shadcn/ui`
- **Data Tables:** TanStack Table (`@tanstack/react-table`)
- **Charts & Telemetry:** Recharts
- **Forms & Client Validation:** React Hook Form + Zod
- **Internationalization:** `next-intl` with `en` (default, LTR), `fr` (LTR), and `ar` (RTL), backed by `messages/en.json`, `messages/fr.json`, and `messages/ar.json`.

### 2.2 Backend (`apps/api`)
- **Framework:** NestJS (TypeScript, REST API)
- **ORM & Migrations:** Prisma ORM (versioned Prisma migrations only)
- **Database:** PostgreSQL
- **Validation & Contracts:** Strict DTO validation (Zod / `class-validator` + `class-transformer` with NestJS `ValidationPipe`) on all API requests, query params, and serialized responses.

### 2.3 Infrastructure & Tooling
- **Containerization:** Docker & Docker Compose (`docker-compose.yml`, `infrastructure/`)
- **Shared Packages:** `packages/shared/` for shared contracts, validation schemas, and domain constants.
- **Version Control:** Git / GitHub (never commit `.env` secrets or credentials).

---

## 3. Modular Monolith Architecture & Multi-Tenant Isolation

### 3.1 Monorepo Structure (`PROJECT.md` §6)
```text
/
├── AGENTS.md              # Engineering constitution (this file)
├── PROJECT.md             # Product & functional specification
├── docs/
│   └── DESIGN.md          # Design tokens & Stitch screen inventory
├── apps/
│   ├── web/               # Next.js App Router application
│   └── api/               # NestJS Modular Monolith application
├── packages/
│   └── shared/            # Shared TypeScript types & validation schemas
├── infrastructure/        # Dockerfiles, DB init, deployment configs
└── docker-compose.yml     # Local development orchestration
```

### 3.2 Backend Domain Separation (`apps/api/src/modules/`)
The NestJS backend MUST be organized as a **Modular Monolith** (`PROJECT.md` §6 & §7) with strict domain module boundaries:
- `auth` & `users` — Authentication, JWT/session lifecycle, password hashing, user preferences (including language preference).
- `workspaces` (Clubs) — Club workspaces, workspace memberships, invitations, roles & permission guards.
- `players` — Global football entities (players, clubs, competitions, seasons, positions, data sources) and search/filter queries.
- `analytics` — Raw vs. normalized statistics, position-peer percentiles, explainable rating methodologies, discovery, and comparison calculations.
- `scouting` — Workspace-private recruitment workflows: shortlists, scouting assignments, structured scouting reports, observations, recruitment pipeline stages, activity logs, and notifications.
- `ai` — Grounded AI Assistant tools and orchestration (deferred until Phase 8).
- `admin` / `imports` / `audit` — Data administration, validated imports, data quality, and audit logging (Phase 9).

### 3.3 Module Boundary Rules
- Each NestJS module owns its controller(s), service(s), DTOs, and Prisma persistence access.
- Cross-module interaction MUST go through exported NestJS module services and explicit DTOs/contracts—never bypass another module's service/guard layer.
- Keep controllers thin: HTTP/auth/tenant guard decoration, DTO validation, and delegation to domain services.

### 3.4 Strict Multi-Tenant Data Isolation (`PROJECT.md` §8)
ScoutIQ enforces strict separation between **Global Football Data** and **Workspace-Private Tenant Data**:
- **Global Data (Shared, Read-Only to Tenants):** Public player profiles, football clubs, competitions, seasons, and publicly sourced statistics.
- **Workspace-Private Data (Isolated per Club via `workspace_id` / `club_id`):** Scouting reports, scout observations, shortlists, shortlist items, recruitment pipeline stages/entries, scouting assignments, workspace members, internal notes, private recruitment decisions, notifications, and private AI conversations.

**Non-Negotiable Isolation Rules:**
1. Every workspace-private database model MUST include a non-nullable `club_id` (or `workspace_id`) foreign key with appropriate indexing.
2. Tenant context MUST be resolved and verified on the **backend** from the authenticated user's verified workspace membership and role guard—never trust a client-supplied `club_id` / `workspace_id` without backend membership validation.
3. Every Prisma query on workspace-private tables MUST include an explicit `club_id` / `workspace_id` filter in its `where` clause.
4. Single-resource lookups by ID (e.g., `GET /reports/:id`) MUST scope by both `id` and `club_id` and return `404` / `403`—never leak existence or fields across workspaces.
5. Never rely on frontend filtering or UI hiding for tenant security.

---

## 4. UI/UX Design Source of Truth (`PROJECT.md` §23, §24 & Google Stitch)

All UI components, color palettes, typography, spacing, data density, and page layouts MUST align with `PROJECT.md` §23–§24 and the Google Stitch project **"ScoutIQ Recruitment Intelligence Platform"** (`projects/9158809810090309007`, `docs/DESIGN.md`).

### 4.1 Design Tokens & Visual Standards (`PROJECT.md` §23)
- **Background:** `#101827`
- **Secondary Background:** `#172235`
- **Card Background:** `#1E293B`
- **Accent (Primary):** `#10B981`
- **Primary Text:** `#F1F5F9`
- **Muted Text:** `#94A3B8`
- **Border:** `#334155`
- **Typography:** `Geist` for headings & tabular metrics (`font-feature-settings: "tnum" 1`) and `Inter` for dense UI and data tables in `en`/`fr`; **`IBM Plex Sans Arabic`** (`400`, `500`, `600`, `700`, CSS variable `--font-arabic`) for all headings, UI text, tables, and buttons when `locale === "ar"`.
- **Mandatory Stitch Inspection:** Before building or updating any UI screen or shared shell component, read `docs/DESIGN.md` and inspect the corresponding screen(s) in Google Stitch via Stitch MCP (`get_screen` using `projects/9158809810090309007/screens/<screen_id>`).
- **Avoid:** Excessive gradients, unnecessary animations, overly decorative UI, excessive rounded cards, excessive whitespace in analytical tables, fake data presented as real, and generic dashboard templates.

### 4.2 Sidebar Navigation Structure (`PROJECT.md` §24)
The collapsible main sidebar MUST organize navigation into these exact 5 groups:
1. **Overview:** Dashboard (`/`)
2. **Intelligence:** Player Database (`/players`), Discovery (`/discovery`), Player Comparison (`/compare`)
3. **Scouting:** Assignments (`/assignments`), Scouting Reports (`/reports`)
4. **Recruitment:** Shortlists (`/shortlists`), Pipeline (`/pipeline`)
5. **Workspace:** AI Assistant (`/assistant`), Notifications (`/notifications`), Settings (`/settings`)

Workspace identity must remain visible in the shell, and the sidebar must support collapsing and expanding.

---

## 5. Strict Multilingual & RTL Architecture (`PROJECT.md` §29)

Multilingual support (`en`, `fr`, `ar`) is an architectural requirement from Day 1, not an afterthought.

1. **Supported Locales & Directionality:**
   - **English (`en`):** Default language, `dir="ltr"`. Baseline dictionary for all translation keys.
   - **French (`fr`):** `dir="ltr"`. Natural, professional football recruitment and scouting terminology (never literal machine translations).
   - **Arabic (`ar`):** `dir="rtl"`. Natural football terminology with full document- and component-level RTL mirroring (`<html lang="ar" dir="rtl">`) and `IBM Plex Sans Arabic` (`--font-arabic`) applied across all Arabic UI components.
2. **Zero Hardcoded UI Text:**
   - Every visible UI label, navigation item, button, tooltip, form label, validation error, empty state, loading state, table header, filter label, badge label, and dialog string MUST come from `next-intl` translation dictionaries (`apps/web/messages/{en,fr,ar}.json`) organized by logical namespaces (`Common`, `Navigation`, `Dashboard`, `Players`, `Discovery`, `Comparison`, `Shortlists`, `Scouting`, `Assignments`, `Reports`, `Recruitment`, `Notifications`, `Settings`, `Authentication`, `Validation`, `Errors`).
   - Do not leave untranslated strings or mix languages unless the text is a proper noun, football club/player name, acronym, or intentionally language-independent value (`PROJECT.md` §29.8).
3. **RTL-Safe Logical CSS Only:**
   - Always use Tailwind logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `border-s`, `border-e`, `text-start`, `text-end`, `rounded-s-*`, `rounded-e-*`, `rtl:rotate-180`, `rtl:-scale-x-100`).
   - **Forbidden:** Hardcoded directional margin/padding/positioning (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`) for layout structure that should mirror in RTL.
4. **UI Feature Definition of Done (`PROJECT.md` §29.11):**
   - No UI feature is complete until it works cleanly in `en` (LTR), `fr` (LTR), and `ar` (RTL) with zero hardcoded text and verified against Stitch RTL layouts.

---

## 6. Coding, Data Integrity & Safety Standards

### 6.1 Zero Fabricated Football Data (`PROJECT.md` §4 & §9)
- **NEVER fabricate** real-world football statistics, player biographical facts, scouting observations, ratings, or data sources.
- Always distinguish **missing/unknown data (`null`)** from **`0`**.
- Track data provenance where applicable: `source`, `source_url` / identifier, `updated_at`, `sample_size` (minutes played), `data_quality`, and `data_confidence`.
- Any synthetic or demo dataset MUST be explicitly flagged (`isSynthetic: true` / `dataOrigin: "SYNTHETIC"`) and visibly badged (`SYNTHETIC DEMO DATA` / `DEMO`) in the UI.
- Explainable ratings only: every rating or percentile must trace back to documented metrics and position-appropriate peer groups.

### 6.2 API & Input Validation
- All NestJS API endpoints MUST validate request payloads, query parameters, and responses using strict DTOs / Zod schemas—never return raw unvalidated Prisma models or silently swallow errors.
- All frontend forms and API boundaries MUST validate inputs using Zod and React Hook Form.

### 6.3 Grounded AI Outputs Only (`PROJECT.md` §19)
- When implemented (`Phase 8`), AI Assistant responses MUST be strictly grounded in retrieved ScoutIQ database records and tool outputs scoped to the user's workspace (`club_id`).
- Cite underlying metrics, reports, and records; explicitly state when data is missing or sample size is insufficient.

### 6.4 Mandatory Confirmation Gates (`PROJECT.md` §25)
Agents MUST stop and ask the user for explicit confirmation BEFORE:
1. **Modifying database schemas or creating/running Prisma migrations** (new models, altered columns, constraints, indexes, or destructive changes).
2. **Installing new dependencies** (adding packages to `apps/api`, `apps/web`, or `packages/shared`).
3. **Advancing to a new major development phase** or performing destructive git/container operations.

### 6.5 General Engineering Discipline
- Inspect existing files before modifying; work on one task at a time; never hardcode secrets or credentials.
- Write automated tests for domain logic, DTO validation, tenant isolation, and critical UI/i18n workflows.
- Report exact files created/modified and exact commands/tests run with their observed results.
