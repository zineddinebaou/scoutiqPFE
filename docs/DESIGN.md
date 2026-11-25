# ScoutIQ Design System (`docs/DESIGN.md`)

> **Source of Truth:** Extracted directly from the Google Stitch project **"ScoutIQ Recruitment Intelligence Platform"** (`projects/9158809810090309007`) and Design System Asset `assets/f3d073a92d4a4591a673373ca38254b2` (`ScoutIQ Platform`, v1) via Stitch MCP.
>
> All UI layouts, components, colors, typography, spacing, and RTL behavior MUST be verified against this document and the corresponding Stitch screen HTML/screenshots (`get_screen`) prior to frontend implementation.

---

## 1. Brand & Aesthetic Philosophy

- **Target Audience:** Sporting directors, chief scouts, head scouts, recruitment analysts, and data analysts operating under high stakes and transfer deadlines.
- **Visual Direction:** Merges the dense analytical precision of elite football intelligence platforms (Opta, StatsBomb) with the fluid minimalism of modern engineering tools (Linear).
- **Emotional Profile:** Authoritative, surgically precise, and discreetly luxurious.
- **Explicit Prohibitions:**
  - No juvenile sci-fi tropes, neon/fluorescent stadium effects, or glowing borders.
  - No excessive gradients, diffuse drop shadows, or decorative animations.
  - No overly rounded cards or excessive whitespace in analytical data tables.
  - No generic SaaS dashboard templates or fabricated/unlabeled placeholder metrics.

---

## 2. Stitch Project Theme Configuration

- **Color Mode:** `DARK`
- **Color Variant:** `FIDELITY`
- **Primary / Brand Override:** `#10b981` (Pitch Emerald)
- **Secondary Override:** `#0ea5e9` (Tactical Cyan)
- **Tertiary Override:** `#f59e0b` (Amber Warning)
- **Neutral Base Override:** `#101827` (Deep Slate Navy)
- **Headline Font:** `GEIST`
- **Body & Label Font:** `INTER`
- **Roundness:** `ROUND_FOUR` (`0.25rem` / `4px` base radius)
- **Spacing Scale:** `2`

---

## 3. Color Tokens

ScoutIQ maintains two synchronized token layers from Stitch:
1. **Semantic UI Tokens** (used in component specs, Tailwind utilities, and `PROJECT.md`)
2. **Stitch Surface/Material Tokens** (used in generated Stitch HTML/CSS variables)

### 3.1 Semantic Surface, Text & Border Tokens

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Canvas Background (Level 0) | `--bg-canvas` | `#101827` | Primary application background and root workspaces |
| Secondary Surface | `--bg-secondary` | `#172235` | Sub-nav rails, filter bays, input backgrounds, rank bar tracks |
| Card / Container (Level 1) | `--bg-card` | `#1E293B` | Metric containers, cards, table containers, profile viewports |
| Alternate Table Row | `--bg-table-alt` | `#131D2E` | Alternating data table rows and subtle row hover state |
| Elevated / Hover Surface (Level 2) | `--bg-elevated` | `#27354A` | Interactive hover states, selected rows, popovers, dropdowns |
| Modal Scrim (Level 3) | `--bg-scrim` | `#0B0F17` (75% opacity) | Backdrop behind modal portals and comparison sheets |
| Primary Text | `--text-primary` | `#F1F5F9` | Player names, statistical benchmarks, quantitative figures |
| Muted Text | `--text-muted` | `#94A3B8` | Measurement units, timestamps, table headers, secondary labels |
| Input Placeholder | `--text-placeholder` | `#64748B` | Search bar and form field placeholder text |
| Hairline Border | `--border-default` | `#334155` | 1px structural dividers on cards, tables, and inputs |
| Elevated Border | `--border-elevated` | `#475569` | Distinct borders on Level 2 popovers and Level 3 modals |

### 3.2 Semantic Accent & Functional Signals

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Primary Metric Accent (Pitch Emerald) | `--accent-primary` | `#10B981` | Elite percentiles (90th+), confirmed signings, primary CTAs, positive delta |
| Primary CTA Hover | `--accent-primary-hover` | `#059669` | Hover state for solid emerald primary buttons |
| Primary CTA Text | `--accent-primary-fg` | `#064E3B` / `#101827` | High-contrast dark slate text on solid `#10B981` buttons |
| Secondary Metric Accent (Tactical Cyan) | `--accent-secondary` | `#0EA5E9` | Ball progression data, passing links, 75th–89th percentiles, input focus ring |
| Warning Indicator (Amber) | `--accent-warning` | `#F59E0B` | Expiring contracts (<12m), injury surveillance, 50th–74th percentiles |
| Critical Alert (Crimson) | `--accent-danger` | `#EF4444` | Medical flags, sanctions, destructive actions, bottom quartile (<25th) |

### 3.3 Stitch `designMd` Full Color Token Map

These exact tokens are defined in the Stitch `ScoutIQ Platform` manifest and appear in Stitch-exported screen HTML:

```yaml
colors:
  background: '#0b1322'
  on-background: '#dbe2f8'
  surface: '#0b1322'
  surface-dim: '#0b1322'
  surface-bright: '#31394a'
  surface-variant: '#2d3545'
  surface-container-lowest: '#060e1d'
  surface-container-low: '#141c2b'
  surface-container: '#18202f'
  surface-container-high: '#222a3a'
  surface-container-highest: '#2d3545'
  on-surface: '#dbe2f8'
  on-surface-variant: '#bbcabf'
  inverse-surface: '#dbe2f8'
  inverse-on-surface: '#293041'
  outline: '#86948a'
  outline-variant: '#3c4a42'
  surface-tint: '#4edea3'
  primary: '#4edea3'
  on-primary: '#003824'
  primary-container: '#10b981'
  on-primary-container: '#00422b'
  inverse-primary: '#006c49'
  primary-fixed: '#6ffbbe'
  primary-fixed-dim: '#4edea3'
  on-primary-fixed: '#002113'
  on-primary-fixed-variant: '#005236'
  secondary: '#89ceff'
  on-secondary: '#00344d'
  secondary-container: '#00a2e6'
  on-secondary-container: '#00344e'
  secondary-fixed: '#c9e6ff'
  secondary-fixed-dim: '#89ceff'
  on-secondary-fixed: '#001e2f'
  on-secondary-fixed-variant: '#004c6e'
  tertiary: '#ffb95f'
  on-tertiary: '#472a00'
  tertiary-container: '#e29100'
  on-tertiary-container: '#523200'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
```

---

## 4. Typography

Dual-font architecture pairing **Geist** (structural titles, KPIs, monospaced numeric outputs) and **Inter** (dense tables, scouting narratives, UI controls).

- **Tabular Numerals Rule:** Apply `font-feature-settings: "tnum" 1` (`tabular-nums` in Tailwind) to all analytical metrics, table rows, percentile badges, and contract/valuation figures to guarantee vertical alignment and prevent horizontal jitter.
- **Multilingual / Arabic Rule:** When locale is `ar` (`dir="rtl"`), use **`IBM Plex Sans Arabic`** (`400`, `500`, `600`, `700`, exposed via CSS variable `--font-arabic`) across all headings, UI controls, tables, and buttons, while `en` and `fr` (`dir="ltr"`) continue using **`Geist`** and **`Inter`**. Preserve `tnum` alignment and readability across all locales.

| Token | Font Family | Size | Weight | Line Height | Letter Spacing | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `display-lg` | `Geist` | `2.5rem` (40px) | `600` | `3rem` (48px) | `-0.03em` | Hero / landing & primary display headers |
| `display-sm` | `Geist` | `1.75rem` (28px) | `600` | `2.25rem` (36px) | `-0.025em` | Page headers & player profile names |
| `headline-metric` | `Geist` | `2rem` (32px) | `700` | `2.25rem` (36px) | `-0.02em` | Primary KPI figures (`98.4`, `0.42 xG/90`) |
| `headline-metric-sm` | `Geist` | `1.25rem` (20px) | `600` | `1.5rem` (24px) | `-0.015em` | Compact card metrics & sub-KPIs |
| `title-md` | `Geist` | `1.125rem` (18px) | `600` | `1.5rem` (24px) | `-0.01em` | Card titles, section headings, modal titles |
| `body-md` | `Inter` | `0.875rem` (14px) | `400` | `1.25rem` (20px) | `0em` | Scouting report narrative & standard UI copy |
| `body-sm` | `Inter` | `0.75rem` (12px) | `400` | `1rem` (16px) | `0.005em` | Secondary descriptions, metadata, timestamps |
| `table-data` | `Inter` | `0.8125rem` (13px) | `400` | `1.125rem` (18px) | `-0.005em` | Analytical table cells |
| `label-mono` | `Geist` | `0.6875rem` (11px) | `600` | `0.875rem` (14px) | `0.04em` | Monospace badges, shortcut hints (`Cmd+K`), tags |
| `label-sm` | `Inter` | `0.6875rem` (11px) | `500` | `0.875rem` (14px) | `0.02em` | Table column headers (`uppercase`, `0.04em`), descriptors |

---

## 5. Layout, Grid & Spacing

Component padding adheres to an absolute **4px / 8px** modular base to maximize above-the-fold data density.

### 5.1 Spacing Tokens

| Token | Value |
| :--- | :--- |
| `space-xs` | `0.25rem` (4px) |
| `space-sm` | `0.5rem` (8px) |
| `space-md` | `0.75rem` (12px) |
| `space-lg` | `1rem` (16px) |
| `space-xl` | `1.5rem` (24px) |
| `gutter` | `1rem` (16px) |
| `gutter-lg` | `1.5rem` (24px) |
| `margin` | `1rem` (16px) |
| `margin-md` | `1.5rem` (24px) |
| `margin-lg` | `2rem` (32px) |

### 5.2 Responsive Breakpoints

- **Desktop (`>= 1440px`):** 12-column adaptive layout, fixed left global sidebar (`64px` collapsed / `240px` expanded), dynamic twin-panel analytical workflows (e.g., player profile + peer percentile distribution), `24px` outer margins, `16px` gutters.
- **Tablet / Small Display (`768px – 1439px`):** 8-column layout, split panels collapse into tabs, filter rails become slide-over sheets, `16px` gutters and margins.
- **Mobile Handheld (`< 768px`):** Single-column stacked stream prioritizing player summary, valuation/rating badge, and horizontal-scroll tables with a frozen sticky lead column (Player Name). `12px` outer margins.

### 5.3 RTL & Logical CSS Requirements

- Use logical CSS properties exclusively (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `border-s`, `border-e`, `margin-inline`, `padding-inline`, `inset-inline-start/end`) so switching between `dir="ltr"` (`en`, `fr`) and `dir="rtl"` (`ar`) mirrors the sidebar, breadcrumbs, tables, drawers, and directional icons cleanly.

---

## 6. Shapes & Elevation

### 6.1 Border Radius (`roundness: ROUND_FOUR`)

| Token | Value | Usage |
| :--- | :--- | :--- |
| `sm` | `0.125rem` (2px) | Micro-indicators |
| `DEFAULT` | `0.25rem` (4px) | Percentile chips, status badges, table chips, inputs, standard buttons |
| `md` | `0.375rem` (6px) | Compact dropdown items |
| `lg` | `0.5rem` (8px) | Analytical cards, profile headers, chart panels, modals |
| `xl` | `0.75rem` (12px) | Large marketing/shell containers only |
| `full` | `9999px` | Circular player avatar masks, add-to-compare icons, single-char rating tokens |

### 6.2 Elevation Tiers (No Diffuse Glows)

- **Level 0 (`#101827`):** Application root canvas.
- **Level 1 (`#1E293B`):** Standard cards and containers, framed with `1px solid #334155`.
- **Level 2 (`#27354A`):** Popovers, dropdowns, floating filter pickers; `border: 1px solid #475569`; shadow: `0px 8px 24px -4px rgba(0, 0, 0, 0.45)`.
- **Level 3 (Modal Portals):** Scrim `#0B0F17` at `75%` opacity; modal `#1E293B` with `1px solid #475569`; shadow: `0px 24px 48px -12px rgba(0, 0, 0, 0.70)`.

---

## 7. Component Specifications

### 7.1 Buttons & Interactive Controls
- **Primary Action:** Solid `#10B981` background, `#064E3B` or `#101827` text, `font-weight: 600`, height `32px` or `36px`, `0.25rem` radius. Hover: `#059669`.
- **Secondary Action:** `#1E293B` surface, `1px solid #334155`, `#F1F5F9` text. Hover: `#27354A` background, `#475569` border.
- **Destructive Action:** Ghost button, `#EF4444` text. Hover: `rgba(239, 68, 68, 0.10)`.

### 7.2 Percentile Chips & Tactical Badges
- **Elite Tier (90th+ percentile):** `bg: rgba(16, 185, 129, 0.12)`, `text: #10B981`, `border: 1px solid rgba(16, 185, 129, 0.3)`
- **Mid-High Tier (75th–89th percentile):** `bg: rgba(14, 165, 233, 0.12)`, `text: #0EA5E9`, `border: 1px solid rgba(14, 165, 233, 0.3)`
- **Average Tier (50th–74th percentile):** `bg: rgba(245, 158, 11, 0.12)`, `text: #F59E0B`, `border: 1px solid rgba(245, 158, 11, 0.3)`
- **Low Tier (<50th percentile):** `bg: rgba(148, 163, 184, 0.10)`, `text: #94A3B8`, `border: 1px solid rgba(148, 163, 184, 0.2)`

### 7.3 High-Density Data Tables (TanStack Table)
- **Header:** Height `32px`, `label-sm`, uppercase, `letter-spacing: 0.04em`, `#94A3B8` text, `border-bottom: 1px solid #334155`.
- **Rows:** Height `40px`, `table-data`, alternating transparent and `#131D2E` background/hover, `1px solid #1E293B` bottom divider.
- **Sticky Lead Column:** Player name/position column anchored inline-start with a separating border from horizontally scrollable metric columns.

### 7.4 Metric Cards & Visualizations (Recharts)
- Container: `#1E293B` with `1px solid #334155`, `rounded-lg` (`0.5rem`).
- Contents: Descriptor (`label-sm`, `#94A3B8`), raw metric (`headline-metric`, `#F1F5F9`, `tnum`), and a `3px`-tall percentile rank bar (`#172235` track with tier-colored fill).

### 7.5 Input Fields & Search Bars
- Background: `#172235`, border: `1px solid #334155`, text: `#F1F5F9`, placeholder: `#64748B`.
- Focus: Border `#0EA5E9` with crisp `0 0 0 1px #0EA5E9` ring (no soft blur).
- Keyboard Shortcut Hint (`Cmd+K`): `#1E293B` background, `#94A3B8` text, `0.25rem` radius, `label-mono`.

---

## 8. Stitch Screen Inventory (`projects/9158809810090309007`)

Use `get_screen` with `projects/9158809810090309007/screens/<screen_id>` to inspect exact layout HTML and reference screenshots.

### 8.1 Desktop Screens (`18` screens)
1. `b4eec803c0d6404ea064650d4707430b` — ScoutIQ Application Shell & Navigation Framework (`2560x4356`)
2. `3ccaa75e414446679399d0c16b0c815c` — Public Landing Page — ScoutIQ Football Intelligence (`2560x8344`)
3. `78d96d7a04be4a5eae2e72b54a9a7bb7` — Public Landing Page — ScoutIQ Football Intelligence (`2560x10124`)
4. `19ab99ed962b4532bc60b143ebc98dd6` — Sign Up — ScoutIQ Football Intelligence (`2560x2088`)
5. `f4c9fbc4c8fb49cf83938d03b0b52509` — Sign Up — ScoutIQ Football Intelligence (`2560x2048`)
6. `5f50eae9ac404ca886922803f4774fe0` — Log In — ScoutIQ Football Intelligence (`2560x2056`)
7. `56306581fb004b889b96daabb47c5a26` — Dashboard — ScoutIQ Football Intelligence (`2560x2888`)
8. `0cb63bbca1494fde92cdc9013bda8198` — Recruitment Intelligence Dashboard — ScoutIQ (`2560x2812`)
9. `1328e02343414f96b5239d8ed19b3a58` — Player Database — ScoutIQ Football Intelligence (`2560x2408`)
10. `1fb38b92b2c94bc3aecd05355a1a7f0c` — Player Database — ScoutIQ Football Intelligence (`2560x2048`)
11. `b88908c27e744e5daf30f88f1bf97fd0` — Player Profile: Alan Varela — ScoutIQ (`2560x3760`)
12. `4a74eb8ba7484edbbe3897bf3bd1daf6` — Player Profile: Alan Varela — ScoutIQ Football Intelligence (`2560x3684`)
13. `a3fd16bcf7734e2c9be94c9ed2c35da1` — Player Discovery — ScoutIQ Football Intelligence (`2560x2048`)
14. `6f0d2c96e9ae4140a87ad1ba925e3912` — Player Comparison — ScoutIQ Football Intelligence (`2560x4048`)
15. `1d84ca9ec7494c9cba6082147c06dfda` — Player Comparison — ScoutIQ Football Intelligence (`2560x4804`)
16. `3405dfd80b714a96b3d72fc9513f2b3c` — Shortlists — ScoutIQ Football Intelligence (`2560x2288`)
17. `0a77f75bbee24c72b0d93bbc5e8fc9c4` — Shortlist Detail: 2025/26 Defensive Midfield (#6) — ScoutIQ Football Intelligence (`2560x2546`)
18. `1dbb60bb042f4656bf69b0a611981879` — Recruitment Pipeline — ScoutIQ Football Intelligence (`2560x2048`)

### 8.2 Mobile Screens (`12` screens)
19. `9f32b21a43e3489f90ba6f6dcbe5f2c5` — Mobile Dashboard — ScoutIQ (`780x2976`)
20. `9e3346bd12d2412b91ba8eb532f63bec` — Mobile Player Database — ScoutIQ (`780x3020`)
21. `b30e34282c7f409994f4491641876f6e` — Mobile Player Profile: Alan Varela — ScoutIQ (`780x3806`)
22. `ac31f5c01b464bdfb9a8ba84fffab22b` — Mobile Player Discovery & Filters — ScoutIQ (`780x2724`)
23. `15d649acd077475dbded66a889535978` — Mobile Player Comparison — ScoutIQ (`874x4794`)
24. `ff980e5fb02f4d7d8f048cc2229641b2` — Mobile Shortlists & Mandates — ScoutIQ (`780x4142`)
25. `e96f266c297440cc984c19236c0a4525` — Mobile Recruitment Pipeline — ScoutIQ (`780x3008`)
26. `a6cf3cdf82bf445fadad276c93128519` — Mobile Scouting Assignments — ScoutIQ (`780x3272`)
27. `721c734e539f4bf29a2e44894430ad36` — Mobile Scouting Match Report — ScoutIQ (`810x3242`)
28. `29a89ccd9d054cb7be163d660354a6af` — Mobile Notifications & Alerts — ScoutIQ (`780x3430`)
29. `a5bc7af05f634573a8f9e78b3fc3e451` — Mobile AI Assistant — ScoutIQ (`780x3070`)
30. `6010b285b7254d8586143766dbbb0dea` — Mobile More Menu & Settings — ScoutIQ (`780x2618`)

### 8.3 Arabic RTL Screens (`3` screens)
31. `5c98bf442496452098a561cdcc6b859e` — لوحة تحكم استخبارات التعاقدات (RTL) — ScoutIQ (`780x3626`)
32. `1ab5719d8ab54c688d7cc58e76cf2597` — ملف اللاعب الاستخباري: ألان فاريلا (RTL) — ScoutIQ (`780x4208`)
33. `2ce7ee21498a4a13bb630e9f06ef1d3e` — مسار التعاقدات (RTL) — ScoutIQ (`780x3516`)
