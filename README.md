# ScoutIQ — B2B Multi-Tenant Football Recruitment Intelligence Platform

ScoutIQ is a B2B multi-tenant SaaS platform designed for football clubs, sporting directors, head scouts, scouts, and recruitment analysts. It unifies global player telemetry, position-peer percentile benchmarking, club-private shortlists, structured scouting reports, and recruitment pipeline management inside an isolated club workspace.

---

## 1. Architecture & Monorepo Structure

ScoutIQ is structured as a modular monolith backend paired with a localized App Router frontend:

```text
/
├── AGENTS.md                 # Engineering constitution & data integrity rules
├── PROJECT.md                # Authoritative product & functional specification
├── docs/
│   └── DESIGN.md             # Design tokens & Google Stitch screen inventory
├── apps/
│   ├── api/                  # NestJS 12 Modular Monolith + Prisma 7 + PostgreSQL
│   │   ├── prisma/           # Schema, migrations, and synthetic demo seed
│   │   ├── src/modules/      # auth, users, workspaces, players, scouting, health
│   │   ├── test/             # Vitest + Supertest E2E & tenant-isolation suite
│   │   └── Dockerfile        # Multi-stage production backend image
│   └── web/                  # Next.js 16 (App Router) + next-intl + Tailwind CSS v4
│       ├── messages/         # Translation dictionaries (en.json, fr.json, ar.json)
│       ├── scripts/          # check-i18n.mjs translation parity audit
│       ├── src/app/[locale]/ # Localized routes (en, fr, ar RTL)
│       └── Dockerfile        # Multi-stage production frontend image
├── packages/
│   └── shared/               # Shared contracts & validation utilities
└── docker-compose.yml        # Local PostgreSQL 16 Alpine orchestration
```

### Multi-Tenant Data Separation

- **Global Football Data (Shared, Read-Only to Tenants):** Players, clubs, competitions, seasons, season statistics, per-90 rates, peer-group percentiles, and data provenance (`isSynthetic`, `dataSource`, `dataConfidence`).
- **Workspace-Private Tenant Data (Strictly Isolated via `workspaceId`):** Shortlists, shortlist members, scouting reports, scout assignments, recruitment pipeline entries, and workspace memberships.
- Every workspace-private endpoint is protected by `JwtAuthGuard` + `WorkspaceGuard`, which validates the authenticated user's membership against the `x-workspace-id` header and enforces `workspaceId` scoping in all Prisma queries.

---

## 2. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`apps/web`)** | Next.js 16 (App Router, Cache Components), TypeScript (`strict`), Tailwind CSS v4 (logical CSS), `shadcn/ui`, TanStack Table, Recharts, `next-intl` |
| **Typography & i18n** | English (`en`, LTR), French (`fr`, LTR) with **Geist** & **Inter**; Arabic (`ar`, RTL) with **IBM Plex Sans Arabic** (`--font-arabic`) |
| **Backend (`apps/api`)** | NestJS 12 (ESM Modular Monolith), Prisma 7 (`@prisma/adapter-pg`), `class-validator` / `class-transformer`, Passport JWT + `bcrypt` |
| **Database** | PostgreSQL 16 (Docker Compose) |
| **Testing & Quality** | Vitest, Supertest, `oxlint`, ESLint, Next.js Typegen + TypeScript |

---

## 3. MVP Feature Set

1. **Authentication & Club Workspaces (`/[locale]/login`):** User registration (transactional User + Club Workspace + `CLUB_ADMIN` membership), JWT login, and multi-workspace context switching (`x-workspace-id`).
2. **Recruitment Intelligence Dashboard (`/[locale]`):** Real-time club KPIs, pipeline stage funnel, priority shortlist targets, and recent scouting reports.
3. **Player Database (`/[locale]/players`):** Server-paginated, sortable, multi-facet analytical table (search, position, max age, minimum minutes), bulk selection for comparison, and shortlist assignment.
4. **Player Profile (`/[locale]/players/[id]`):** Identity header, `ScoutIQ Rating`, `SYNTHETIC DEMO DATA` transparency badges, `Overview` (9-axis Recharts percentile radar + per-90 cards), `Statistics` (raw totals, per-90 rates, peer-group percentiles), and workspace-private `Scouting Reports` creation/feed.
5. **Player Comparison (`/[locale]/compare`):** Dynamic 2–4 player selection, overlaid multi-player Recharts radar, side-by-side metric matrix, and contextual advisories for cross-position comparisons or low sample minutes (`< 900` min).
6. **Workspace Shortlists (`/[locale]/shortlists`):** Create priority shortlists, manage member targets, remove players, and launch 2–4 player comparisons directly.
7. **Scouting Reports Archive (`/[locale]/reports`):** Recommendation-filtered archive (`RECOMMEND`, `SHORTLIST`, `WATCH`, `REJECT`) with modal inspection for `strengths`, `weaknesses`, and `overallAssessment`.
8. **Recruitment Pipeline (`/[locale]/pipeline`):** 8-stage horizontal Kanban board (`IDENTIFIED` → `SIGNED` / `REJECTED`) with optimistic stage transitions persisted via `PATCH /api/v1/scouting/pipeline/:id/stage` and RTL-safe scrolling.

---

## 4. Environment Variables

Copy the example templates before starting local services:

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
```

### Root / PostgreSQL (`.env`)

| Variable | Description | Example |
| :--- | :--- | :--- |
| `POSTGRES_USER` | PostgreSQL user | `scoutiq` |
| `POSTGRES_PASSWORD` | PostgreSQL password | `scoutiq_dev_password` |
| `POSTGRES_DB` | Database name | `scoutiq` |
| `POSTGRES_PORT` | Host port mapped to container `5432` | `5433` |

### Backend API (`apps/api/.env`)

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection URI | `postgresql://scoutiq:scoutiq_dev_password@localhost:5433/scoutiq?schema=public` |
| `PORT` | NestJS HTTP port | `4000` |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:3000` |
| `JWT_SECRET` | Strong random signing secret (min 16 chars) | `replace-with-a-strong-random-jwt-secret` |
| `JWT_EXPIRES_IN` | JWT lifetime | `7d` |

### Frontend (`apps/web/.env.local`)

| Variable | Description | Example |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Base URL for the NestJS REST API | `http://localhost:4000/api/v1` |

---

## 5. Local Development Setup

### Prerequisites
- Node.js `>= 22` and `npm`
- Docker & Docker Compose

### Step 1: Start PostgreSQL

```bash
docker compose up -d postgres
```

Verify the container is healthy (`scoutiq-postgres` listening on your configured `POSTGRES_PORT`, e.g., `5433`).

### Step 2: Configure, Migrate, and Seed the Backend (`apps/api`)

```bash
cd apps/api
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run start:dev
```

The API will listen on `http://localhost:4000/api/v1`.

> **Note:** Seeded football records are explicitly flagged with `isSynthetic: true` and `dataSource: "SYNTHETIC_DEMO_SEED"` in accordance with `PROJECT.md` §9.

### Step 3: Start the Frontend (`apps/web`)

```bash
cd apps/web
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1" > .env.local
npm run dev
```

Open `http://localhost:3000/en`, `http://localhost:3000/fr`, or `http://localhost:3000/ar`.

---

## 6. Testing, Auditing & Build Verification

### Backend (`apps/api`)

```bash
cd apps/api
npm test              # Unit tests (Vitest)
npm run test:e2e      # E2E & Multi-Tenant Isolation suite (requires running PostgreSQL)
npm run lint          # oxlint type-aware check
npm run build         # NestJS production build -> dist/main.js
```

### Frontend (`apps/web`)

```bash
cd apps/web
node scripts/check-i18n.mjs  # Verify 100% key parity across en.json, fr.json, and ar.json
npx next typegen             # Generate Next.js App Router route types
npx tsc --noEmit             # Strict TypeScript check
npm run lint                 # ESLint
npm run build                # Next.js production build
```

---

## 7. Cloud Deployment (PostgreSQL + Render/Railway + Vercel)

### Step 1: Provision PostgreSQL & Deploy Backend (`apps/api`) on Render or Railway

1. Create a managed **PostgreSQL 16** database on Render, Railway, Neon, or Supabase and copy its connection string (`DATABASE_URL`).
2. Deploy `apps/api` as a Node Web Service (Root Directory: `apps/api`):
   - **Build Command:** `npm ci && npx prisma generate && npm run build`
   - **Start Command:** `npm run start:prod` (runs `npx prisma migrate deploy && node dist/main`)
3. Set the required **Backend Environment Variables**:
   - `DATABASE_URL` — Managed PostgreSQL connection URI
   - `PORT` — `4000` (or platform-assigned port)
   - `JWT_SECRET` — Strong random secret (`>= 16` chars, e.g. `openssl rand -hex 32`)
   - `JWT_EXPIRES_IN` — `7d`
   - `CORS_ORIGIN` or `FRONTEND_URL` — Your deployed Vercel URL (e.g., `https://scoutiq.vercel.app`, comma-separated if multiple)
   - `GEMINI_API_KEY` *(optional)* — Google AI Studio free key for Gemini 2.5 Flash tool-calling (omitting it activates the deterministic local tool-router fallback)
4. *(Optional Demo Data)* Run once against the production/staging DB if synthetic seed records and annual plans are needed:
   ```bash
   npx prisma db seed
   ```

### Step 2: Deploy Frontend (`apps/web`) on Vercel

1. Import the repository in Vercel with **Root Directory** set to `apps/web` and Framework Preset **Next.js**.
2. Configure the **Frontend Environment Variable**:
   - `NEXT_PUBLIC_API_URL` — Public backend URL including prefix, e.g. `https://scoutiq-api.onrender.com/api/v1`
3. Deploy and verify `CORS_ORIGIN` / `FRONTEND_URL` on the backend matches the live Vercel origin exactly.

---

## 8. Production Container Builds

Multi-stage Dockerfiles are provided for both services:

```bash
# Build Backend API image
docker build -t scoutiq-api:latest ./apps/api

# Build Frontend Web image (bake public API URL at build time)
docker build \
  --build-arg NEXT_PUBLIC_API_URL=https://api.example.com/api/v1 \
  -t scoutiq-web:latest \
  ./apps/web
```

Before starting `scoutiq-api` against a production database, run Prisma migrations:

```bash
docker run --rm -e DATABASE_URL="<prod-postgres-url>" scoutiq-api:latest npx prisma migrate deploy
```
