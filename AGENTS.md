# AGENTS.md — ScoutIQ Engineering Constitution

This file is the permanent engineering constitution for **ScoutIQ**. Every AI coding agent and contributor working in this repository MUST read and follow `AGENTS.md`, `PROJECT.md`, and `docs/DESIGN.md` before planning, generating, or modifying any code.

> **Precedence Rule:** `PROJECT.md` defines the product vision, domain concepts, i18n rules, and functional requirements. Where `PROJECT.md` references an earlier stack or monorepo layout draft (NestJS, Prisma, `apps/web`, `apps/api`), **`AGENTS.md` supersedes it**. This repository uses `frontend/` (Next.js App Router) and `backend/` (FastAPI + SQLAlchemy 2 + Alembic + PostgreSQL).

---

## 1. Project Summary & MVP Boundaries

### 1.1 What ScoutIQ Is
ScoutIQ is a **B2B multi-tenant Football Recruitment Intelligence SaaS platform** built for football clubs, sporting directors, head scouts, scouts, recruitment analysts, and data analysts. It centralizes player discovery, statistical analysis, peer-group comparison, shortlisting, scouting assignments, structured scouting reports, and recruitment pipeline tracking into a single club workspace.

ScoutIQ is **not** a football news site, betting app, or fan-oriented platform.

### 1.2 Core MVP Scope (Phases 1–7 of `PROJECT.md`)
Build incrementally in strict phase order without skipping foundational layers:
1. **Foundation (`Phase 1`):** `frontend/`, `backend/`, PostgreSQL, Docker & Docker Compose, Alembic setup, healthchecks, and base API/auth plumbing.
2. **Workspace & Tenant Foundation (`Phase 2`):** Authentication, Users, Clubs (Workspaces), Club Memberships, Roles (`Club Admin`, `Sporting Director`, `Head Scout`, `Scout`, `Analyst`, `Viewer`), and strict backend `club_id` tenant isolation.
3. **Football Data Foundation (`Phase 3`):** Global football entities (Players, Clubs/Teams, Competitions, Seasons, Positions, Statistics) with explicit data-source provenance, update timestamps, sample-size tracking, and `DEMO`/`SYNTHETIC` flagging where applicable.
4. **Player Database & Profiles (`Phase 4`):** High-density analytical player table (search, pagination, sorting, multi-facet filtering) and tabbed Player Profiles (`Overview`, `Statistics`, `Scouting Reports`, `Observations`, `Recruitment History`) with explainable ratings and position-peer percentiles.
5. **Discovery & Comparison (`Phase 5`):** Advanced position/metric discovery and side-by-side Player Comparison (maximum 4 players initially, radar charts, peer percentiles, minutes/confidence warnings).
6. **Scouting Workspace (`Phase 6`):** Workspace-private Shortlists (`High`/`Medium`/`Low` priority), Scouting Assignments, Structured Scouting Reports, and Observations.
7. **Recruitment Pipeline (`Phase 7`):** Configurable recruitment stages (`Identified`, `Initial Review`, `Scouting`, `Shortlisted`, `Contact`, `Negotiation`, `Signed`, `Rejected`) with Kanban and Table views plus activity history.
8. **Multilingual Architecture from Day 1 (`PROJECT.md` §29):** Full architectural support for **English (`en`, default, LTR)**, **French (`fr`, LTR)**, and **Arabic (`ar`, RTL)** using centralized translation dictionaries and logical CSS properties—never hardcode visible UI strings.

### 1.3 Strict Out-of-Scope / Post-MVP Deferrals
- **Do NOT prematurely introduce:** Redis, Microservices, Kubernetes, message brokers, or distributed caching/orchestration (`PROJECT.md` §5).
- **Do NOT implement the AI Assistant (`ai` module) early:** Per `PROJECT.md` §19 and §27, AI features (`Phase 8`) MUST wait until the core player database, search, and recruitment workflows are functional and reliable.
- **Do NOT over-engineer custom RBAC builders** before the foundational workspace membership and role model is complete.
- **Do NOT implement the entire application in a single pass.** Work one task/module at a time and confirm before moving to the next major phase.

---

## 2. Strict Technology Stack Rules

No stack substitutions or unapproved frameworks are permitted.

### 2.1 Frontend (`frontend/`)
- **Framework:** Next.js (App Router exclusively — no `pages/` router)
- **Language:** TypeScript (`strict: true`)
- **Styling:** Tailwind CSS (with logical CSS utilities for LTR/RTL support)
- **Component Primitives:** `shadcn/ui`
- **Data Tables:** TanStack Table (`@tanstack/react-table`)
- **Charts & Telemetry:** Recharts
- **Forms & Client Validation:** React Hook Form + Zod
- **i18n:** Centralized dictionary-based localization (`en`, `fr`, `ar`) with dynamic `lang` and `dir` (`ltr` / `rtl`) on `<html>`.

### 2.2 Backend (`backend/`)
- **Framework:** FastAPI (Python)
- **Validation & Contracts:** Pydantic v2 (`BaseModel`, `ConfigDict`) for all API requests, queries, and responses
- **ORM:** SQLAlchemy 2.0 (typed `DeclarativeBase`, `Mapped`, `mapped_column`, explicit transactions)
- **Migrations:** Alembic (versioned schema migrations only — never `create_all()` in production paths)
- **Database:** PostgreSQL

### 2.3 Infrastructure & Tooling
- **Containerization:** Docker & Docker Compose (`docker-compose.yml` for local PostgreSQL, backend, and frontend services)
- **Version Control:** Git / GitHub (never commit `.env` secrets or credentials)

---

## 3. Modular Monolith Architecture & Multi-Tenant Isolation

### 3.1 Repository Structure
```text
/
├── AGENTS.md              # Engineering constitution (this file)
├── PROJECT.md             # Product & functional specification
├── docs/
│   └── DESIGN.md          # Design tokens & Stitch screen inventory
├── frontend/              # Next.js App Router application
├── backend/               # FastAPI Modular Monolith application
└── docker-compose.yml     # Local development orchestration
```

### 3.2 Backend Domain Separation
The backend MUST be organized as a **Modular Monolith** with strict domain boundaries under `backend/app/modules/` (with shared database/security/config primitives under `backend/app/core/`):

1. `auth` — Authentication, token/session lifecycle, password hashing, current-user resolution.
2. `clubs` — Club/Workspace tenants, memberships, invitations, club-scoped roles & permission guards, club settings.
3. `players` — Global football entities (players, football clubs/teams, competitions, seasons, positions, data-source provenance) and player search/filter queries.
4. `analytics` — Raw vs. normalized statistics, position-peer percentile calculations, explainable rating methodologies, comparison datasets, sample-size/confidence indicators.
5. `scouting` — Tenant-private recruitment workflows: shortlists, scouting assignments, structured scouting reports, observations, recruitment pipeline stages, activity logs, and notifications.
6. `ai` — Grounded AI Assistant tools and query orchestration (stubbed/deferred until Phase 8).

### 3.3 Module Boundary Rules
- Each domain module owns its own `models.py` (or `models/`), `schemas.py`, `router.py`, `service.py`, and `repository.py`.
- Modules MUST communicate through explicit service functions/interfaces and Pydantic schemas.
- **Forbidden:** Directly importing or querying another module's internal ORM models from a foreign router or bypassing a module's service/tenant-guard layer.
- Keep FastAPI routers thin: HTTP parsing, dependency injection, Pydantic response serialization, and delegation to `service.py`.

### 3.4 Strict Multi-Tenant Data Isolation (`club_id`)
ScoutIQ enforces strict separation between **Global Football Data** and **Club-Private Tenant Data**:

- **Global Data (Shared, Read-Only to Tenants):** Public player profiles, football clubs, competitions, seasons, positions, and publicly sourced statistics (`players`, `analytics` global metrics).
- **Tenant-Private Data (Isolated per Club via `club_id`):** Shortlists, shortlist items, scouting assignments, scouting reports, observations, recruitment pipeline stages/entries, activity logs, notifications, workspace members, internal notes, and private AI conversation history.

**Non-Negotiable Isolation Rules:**
1. Every tenant-private database table MUST include a non-nullable `club_id` foreign key (indexed, usually leading composite index `(club_id, ...)`).
2. `club_id` MUST be resolved and verified on the **backend** from the authenticated user's verified club membership (`CurrentClubContext` dependency)—never trust a raw `club_id` in a request body or query param without verifying membership and role permissions.
3. Every repository query on tenant-private tables MUST include an explicit `WHERE club_id = :club_id` predicate.
4. Cross-tenant resource lookups by ID (e.g., `GET /reports/{id}`) MUST filter by both `id` and `club_id` and return `404` / `403`—never leak existence or fields of another club's data.
5. Never rely on frontend filtering or UI hiding for tenant security.

---

## 4. UI/UX Design Source of Truth (Google Stitch)

All UI components, color palettes, typography, spacing, data density, and page layouts MUST match the Google Stitch project **"ScoutIQ Recruitment Intelligence Platform"** (`projects/9158809810090309007`, Design System `assets/f3d073a92d4a4591a673373ca38254b2`).

### 4.1 Mandatory Agent Workflow for UI Work
1. Read `docs/DESIGN.md` first for all extracted tokens, typography rules, elevation levels, and screen IDs.
2. Before building or updating any UI screen or shared shell component, fetch the corresponding screen(s) from Google Stitch via the Stitch MCP server (`get_screen` using `projects/9158809810090309007/screens/<screen_id>`) and inspect its layout, hierarchy, HTML structure, and screenshot.
3. Preserve the **dark navy/charcoal theme** (`#101827` / `#0b1322` canvas, `#172235` / `#141c2b` secondary bays, `#1E293B` / `#18202f` cards, `#334155` 1px borders) and **Pitch Emerald** (`#10B981` / `#4edea3`) primary accents, paired with **Tactical Cyan** (`#0EA5E9`), **Amber** (`#F59E0B`), and **Crimson** (`#EF4444`) semantic signals.
4. Use **Geist** for titles, KPIs, and monospaced numeric metrics (`tnum`), and **Inter** for dense analytical tables and UI copy.
5. Implement every UI feature cleanly across **English (`en`, LTR)**, **French (`fr`, LTR)**, and **Arabic (`ar`, RTL)** using logical CSS (`ms-*`, `me-*`, `ps-*`, `pe-*`) and verify against the Stitch RTL reference screens.

---

## 5. Coding, Data Integrity & Safety Standards

### 5.1 Zero Fabricated Football Data
- **NEVER fabricate** real-world football statistics, player biographical facts, transfer valuations, ratings, scouting observations, or data sources.
- Always distinguish **missing/unknown data (`null`)** from **`0`**.
- Track data provenance where applicable: `source`, `source_url` / identifier, `updated_at`, `sample_size` (e.g., minutes played), `data_quality`, and `data_confidence`.
- Any synthetic or seed dataset created for development, testing, or demos MUST be explicitly flagged in the database/API (`is_synthetic = true` / `data_origin = "SYNTHETIC"`) and visibly badged as **`DEMO`** or **`SYNTHETIC`** in the UI.
- Explainable ratings only: every rating or percentile must trace back to documented metrics and position-appropriate peer groups—never generate arbitrary opaque numbers.

### 5.2 API & Input Validation (Pydantic & Zod)
- **All FastAPI endpoints** MUST validate request payloads, query parameters, and response bodies using **Pydantic v2** schemas.
- Never return raw SQLAlchemy models or unvalidated dictionaries from API routes.
- Never silently swallow errors; return structured HTTP errors with explicit status codes (`400`, `401`, `403`, `404`, `422`, `409`).
- On the frontend, validate all form inputs and API boundary responses using **Zod** and **React Hook Form**.

### 5.3 Grounded AI Outputs Only
- When the `ai` module is implemented (`Phase 8`), all AI outputs MUST be **strictly grounded** in retrieved ScoutIQ database records and tool-call results scoped to the user's `club_id`.
- The AI MUST cite the underlying statistics, reports, or player records it used.
- When data is missing or sample size (e.g., minutes played) is insufficient, the AI MUST explicitly state that the data is unavailable or insufficient—never hallucinate or extrapolate unverified stats.

### 5.4 Mandatory Confirmation Gates
Agents MUST stop and ask the user for explicit confirmation BEFORE:
1. **Modifying database schemas or creating/running Alembic migrations** (new tables, altered columns, constraints, indexes, or destructive changes).
2. **Installing new dependencies** (adding Python packages to `backend` or npm packages to `frontend`).
3. **Advancing to a new major development phase** or performing destructive git/container operations.

### 5.5 General Engineering Discipline
- Inspect existing files before modifying; never overwrite files blindly.
- Keep functions modular, typed, and single-purpose.
- Never hardcode secrets, API keys, JWT secrets, or database passwords—use `.env.example` templates and environment variables.
- Write automated tests (Pytest for backend domain logic, Pydantic validation, and `club_id` tenant isolation; frontend component/i18n/RTL checks) for every implemented module.
- After completing any change, report the exact files created/modified and the exact commands/tests run with their observed results.
