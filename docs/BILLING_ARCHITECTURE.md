# ScoutIQ Pricing, Subscription & Billing Architecture (`docs/BILLING_ARCHITECTURE.md`)

This document is the authoritative specification for ScoutIQ's commercial plans, workspace subscriptions, usage metering, and entitlement enforcement. All backend subscription guards, usage meters, billing endpoints, and frontend pricing/plan UIs MUST adhere strictly to this specification.

---

## 1. Commercial Principles

1. **Annual Subscriptions Only:** All plans operate on an annual billing cycle (`billingPeriod = "ANNUAL"`) priced in Euros (`currency = "EUR"`).
2. **No Free Plan or Unverified Free Trial:** ScoutIQ is a high-trust B2B football recruitment platform. Workspaces require an active paid subscription (`status = ACTIVE`) to access workspace-private scouting workflows, AI queries, CSV/JSON imports, and exports.
3. **Strict Separation from RBAC:**
   - **RBAC (`WorkspaceRole`):** Controls *user permissions* inside a club workspace (`CLUB_ADMIN`, `SPORTING_DIRECTOR`, `HEAD_SCOUT`, `SCOUT`, `ANALYST`, `VIEWER`).
   - **Subscriptions (`Subscription` + `SubscriptionPlan`):** Control *workspace entitlements, feature flags, and usage quotas*.
   - Backend endpoints MUST verify **both** layers independently: a `CLUB_ADMIN` on `SCOUT` remains bound by `SCOUT` quotas, and a `VIEWER` on `CLUB_ENTERPRISE` remains read-only under RBAC.
4. **Backend-Enforced Quotas:** Never rely on frontend UI hiding for plan limits or feature gates. Every limit MUST be enforced by backend NestJS services/guards against `Subscription`, `SubscriptionPlan`, and `SubscriptionUsage`.

---

## 2. Plan Tiers (`PlanTier`)

| Plan Code | Display Name | Target Segment | Annual Price (EUR) | Max Members (`maxMembers`) | Max Shortlists (`maxShortlists`) | Max Shortlist Players (`maxShortlistPlayers`) | Max Pipeline Entries | Annual Reports (`maxReportsPerYear`, `YYYY`) | Monthly AI Requests (`maxAiRequestsPerMonth`, `YYYY-MM`) | Annual Exports (`maxExportsPerYear`, `YYYY`) | Max Compare Players |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `SCOUT` | **Scout** | Independent Scouts & Talent Spotters | €99 / yr | `1` | `3` | `30` | `15` | `50` | `30` | `12` | `2` |
| `AGENT` | **Agent** | Licensed Player Agents & Boutiques | €249 / yr | `3` | `10` | `100` | `50` | `150` | `100` | `40` | `4` |
| `CLUB_STARTER` | **Club Starter** | Emerging-Market & Lower-Division Clubs | €499 / yr | `5` | `15` | `150` | `75` | `300` | `150` | `60` | `4` |
| `CLUB_PRO` | **Club Professional** | Professional Clubs & Multi-Scout Departments | €999 / yr | `15` | `50` | `500` | `250` | `1,200` | `500` | `240` | `4` |
| `CLUB_ENTERPRISE` | **Club Enterprise** | Multi-Club Groups, Federations & Custom Deployments | Custom (`null`) | Unlimited (`null`) | Unlimited (`null`) | Unlimited (`null`) | Unlimited (`null`) | Unlimited (`null`) | Unlimited (`null`) | Unlimited (`null`) | `4` |

### Feature Flags (`SubscriptionPlan.features` JSON)

- `csvImport` (`boolean`): `false` on `SCOUT`; `true` on `AGENT`, `CLUB_STARTER`, `CLUB_PRO`, `CLUB_ENTERPRISE`.
- `aiAssistant` (`boolean`): `true` on all tiers (governed by `maxAiRequestsPerMonth`).
- `pipelineKanban` (`boolean`): `true` on all tiers (governed by `maxPipelineEntries`).
- `scoutingReports` (`boolean`): `true` on all tiers (governed by `maxReportsPerYear`).
- `prioritySupport` (`boolean`): `true` on `CLUB_PRO` and `CLUB_ENTERPRISE`.
- `customIntegrations` (`boolean`): `true` on `CLUB_ENTERPRISE`.

---

## 3. Data Model & Relationships (`apps/api/prisma/schema.prisma`)

1. **`SubscriptionPlan` (Global Catalog):**
   - Stores plan metadata (`code` unique `PlanTier`, `name`, `targetSegment`, `annualPriceEur` nullable `Int`, `currency`, `billingPeriod`, `features` JSON, `limits` JSON, `isActive`, `sortOrder`).
   - Seeded and managed centrally so limits and pricing can be tuned without altering RBAC logic.
2. **`Subscription` (1:1 per `Workspace`):**
   - Links `workspaceId` (`@unique` FK to `Workspace`, `onDelete: Cascade`) to `planId` (FK to `SubscriptionPlan`, `onDelete: Restrict`).
   - Tracks lifecycle `status` (`PENDING`, `ACTIVE`, `PAST_DUE`, `SUSPENDED`, `CANCELLED`, `EXPIRED`), `startDate`, `renewalDate`, `expiresAt`, `paymentStatus`, and optional `externalRef` (payment provider invoice/checkout ID).
3. **`SubscriptionUsage` (1:N per `Subscription`):**
   - Tracks metered actions via `(subscriptionId, metricType, periodKey)` with a composite `@@unique([subscriptionId, metricType, periodKey])` constraint and `usedCount` (`@default(0)`).

---

## 4. Usage Metering & Period Keys (`UsageMetricType`)

Different quotas reset on different cadences using deterministic UTC `periodKey` strings:

| Metric Type | Cadence | `periodKey` Format | Example | Reset Behavior |
| :--- | :--- | :--- | :--- | :--- |
| `AI_REQUEST` | Monthly | `YYYY-MM` (UTC) | `"2026-11"` | Automatically rolls into a new row on the 1st of each UTC month |
| `SCOUTING_REPORT` | Annual | `YYYY` (UTC) | `"2026"` | Tracks annual report volume per calendar year |
| `DATA_EXPORT` | Annual | `YYYY` (UTC) | `"2026"` | Tracks annual CSV/dossier exports per calendar year |

- Static capacity limits (`maxUsers`, `maxShortlists`, `maxPipelineEntries`) are checked directly via live Prisma `COUNT(*)` queries scoped to `workspaceId`.
- Metered counters (`AI_REQUEST`, `SCOUTING_REPORT`, `DATA_EXPORT`) are atomically incremented via `prisma.subscriptionUsage.upsert({ where: { subscriptionId_metricType_periodKey: ... }, create: { ..., usedCount: 1 }, update: { usedCount: { increment: 1 } } })`.
