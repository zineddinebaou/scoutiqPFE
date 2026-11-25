# ScoutIQ — Project Specification

## 1. Project Overview

ScoutIQ is a Football Recruitment Intelligence Platform designed to help football clubs, scouts, sporting directors, analysts, and recruitment teams make smarter, data-driven player recruitment decisions.

ScoutIQ is not a football news website or a fan-oriented platform. It is a professional SaaS product focused on player scouting, football analytics, recruitment workflows, player discovery, comparisons, and scouting management.

The platform aims to centralize football intelligence into a single workspace.

## 2. Core Objectives

ScoutIQ aims to:

- Discover players based on specific recruitment criteria.
- Analyze players using football statistics and contextual metrics.
- Compare multiple players objectively.
- Build and manage recruitment shortlists.
- Organize scouting assignments.
- Create and manage structured scouting reports.
- Track players through recruitment pipelines.
- Provide intelligent insights based on available data.
- Support club-specific scouting workflows.
- Provide an AI Assistant grounded in ScoutIQ data.

## 3. Target Users

ScoutIQ targets:

- Sporting Directors
- Head Scouts
- Football Scouts
- Recruitment Analysts
- Data Analysts
- Club Recruitment Departments
- Football Organizations

## 4. Product Philosophy

ScoutIQ must prioritize:

1. Data accuracy.
2. Professional football recruitment workflows.
3. Explainable intelligence.
4. Ease of use.
5. Performance.
6. Scalability.
7. Data transparency.
8. Security.
9. Multi-tenant isolation.
10. Evidence-based analysis.

Never fabricate real football statistics, player information, scouting observations, ratings, sources, or intelligence.

Synthetic data must always be clearly identified as DEMO or SYNTHETIC.

## 5. Technology Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- TanStack Table
- Recharts
- React Hook Form
- Zod

### Backend

- NestJS
- TypeScript
- REST API

### Database

- PostgreSQL
- Prisma ORM

### Infrastructure

- Docker
- Docker Compose
- Git
- GitHub

### Future Technologies

These must not be introduced prematurely:

- Redis
- Microservices
- Kubernetes
- Complex distributed systems

ScoutIQ should initially use a Modular Monolith architecture.

## 6. Architecture

ScoutIQ must use a Modular Monolith.

The frontend and backend are separate applications within a monorepo.

Expected structure:

ScoutIQ/
├── apps/
│   ├── web/
│   │   └── Next.js application
│   └── api/
│       └── NestJS application
├── packages/
│   └── shared/
├── docs/
├── infrastructure/
├── docker-compose.yml
├── pnpm-workspace.yaml
├── PROJECT.md
└── README.md

The architecture must be modular, maintainable, and suitable for gradual expansion.

Avoid unnecessary architectural complexity.

## 7. Core Backend Modules

The backend architecture should gradually contain the following modules:

- Authentication
- Users
- Workspaces
- Workspace Members
- Roles and Permissions
- Players
- Clubs
- Competitions
- Seasons
- Player Statistics
- Player Ratings
- Discovery
- Comparison
- Shortlists
- Scouting Assignments
- Scouting Reports
- Observations
- Recruitment Pipeline
- Notifications
- AI Assistant
- Administration
- Imports
- Audit Logs

Do not implement all modules simultaneously.

Build each module incrementally.

## 8. Multi-Tenant Architecture

ScoutIQ is a multi-tenant SaaS platform.

Each club or organization must have its own workspace.

Workspace-specific data must be isolated.

Workspace-private data includes:

- Scouting reports
- Scout observations
- Shortlists
- Recruitment pipelines
- Assignments
- Workspace members
- Internal notes
- Private recruitment decisions

Global data may include:

- Public player profiles
- Clubs
- Competitions
- Seasons
- Publicly sourced statistics

The architecture must distinguish between global football data and private workspace data.

Never expose private data from one workspace to another.

Tenant isolation must be considered from the beginning of database and API development.

Do not rely only on frontend restrictions for security.

Workspace access must be validated on the backend.

## 9. Data Integrity and Data Sources

Every data integration must respect the following principles:

- Never invent statistics.
- Never present synthetic data as real.
- Track the source of important data when possible.
- Track data collection or update dates.
- Consider sample size when interpreting statistics.
- Distinguish missing data from zero.
- Consider competition level and playing context.
- Consider minutes played when interpreting performance.
- Avoid misleading comparisons between players with insufficient data.

Where possible, data entities should support:

- Source
- Source URL or identifier
- Data update date
- Data quality
- Data confidence
- Sample size

Do not scrape or integrate data sources without considering their licensing and commercial usage restrictions.

## 10. Player Database

The Player Database is one of ScoutIQ's core features.

It should eventually support:

- Player search
- Pagination
- Sorting
- Filtering
- Age filtering
- Position filtering
- Club filtering
- Competition filtering
- Nationality filtering
- Minutes played filtering
- Statistical filtering
- Player ratings
- Percentiles
- Saved views
- Bulk selection
- Player profile navigation

The primary interface should be an analytical table.

The interface must remain fast and usable with large datasets.

## 11. Player Profiles

Each player profile should provide a comprehensive football intelligence overview.

The profile may contain:

- Player identity
- Name
- Age
- Date of birth
- Nationality
- Position
- Secondary positions
- Club
- Competition
- Height
- Preferred foot
- Profile image, if available and licensed
- Player statistics
- Player rating
- Percentiles
- Strengths
- Weaknesses
- Data confidence
- Data sources
- Scouting reports
- Observations
- Recruitment history

The profile should be organized into tabs:

- Overview
- Statistics
- Scouting Reports
- Observations
- Recruitment History

Do not invent player information.

## 12. Player Intelligence and Ratings

ScoutIQ may develop a player rating system.

Ratings must be explainable.

The rating system should consider:

- Position
- Role
- Statistical performance
- Playing time
- Competition context
- Statistical sample size
- Relevant performance metrics

Ratings should not be arbitrary AI-generated numbers.

Every rating must have a documented methodology.

Percentiles should be calculated using appropriate comparison groups.

For example, comparing central defenders with central defenders rather than comparing all positions together.

The system must distinguish between:

- Raw statistics
- Normalized statistics
- Percentiles
- Scout evaluations
- Composite ratings

## 13. Player Comparison

Users should be able to compare a maximum of four players initially.

Comparison should support:

- Statistical comparison
- Position-specific metrics
- Percentiles
- Radar charts
- Strengths and weaknesses
- Player ratings
- Contextual differences
- Minutes played
- Data confidence

Comparisons should avoid misleading conclusions when players have different roles, competition levels, or insufficient playing time.

## 14. Discovery

Discovery helps users find players.

It should support:

- Advanced filtering
- Position-specific filters
- Age ranges
- Competition
- Club
- Nationality
- Statistical criteria
- Player ratings
- Percentiles

Discovery sections may include:

- Young Talents
- Under-the-Radar Players
- Position-Based Discovery
- Players Matching Criteria

Do not claim that players are trending unless ScoutIQ possesses actual data supporting such claims.

## 15. Shortlists

Users must be able to create multiple shortlists.

Shortlists should support:

- Name
- Description
- Players
- Priority
- Notes
- Assigned scouts
- Status
- Comparison
- Player removal
- Player addition
- Activity history

Priority levels:

- High
- Medium
- Low

Shortlists should support table-based analysis and potentially Kanban visualization.

## 16. Scouting Assignments

Scouting assignments should allow recruitment teams to assign scouting tasks to members.

Assignments should support:

- Player
- Assigned scout
- Deadline
- Status
- Priority
- Instructions
- Notes
- Completion status

The system should support assignment filtering and task management.

## 17. Scouting Reports

Scouting reports must be structured.

Report sections may include:

- Technical Evaluation
- Tactical Evaluation
- Physical Evaluation
- Mental Evaluation
- Strengths
- Weaknesses
- Overall Assessment
- Recommendation

Reports should support:

- Author
- Player
- Workspace
- Creation date
- Update date
- Ratings
- Structured observations
- Recommendation

Reports must remain workspace-private unless explicitly shared through an authorized feature.

## 18. Recruitment Pipeline

ScoutIQ must support a recruitment pipeline for tracking players through recruitment stages.

The pipeline should initially support:

- Kanban view
- Table view
- Configurable stages
- Player movement between stages
- Priority
- Assigned scout
- Notes
- Activity history

Example stages:

- Identified
- Initial Review
- Scouting
- Shortlisted
- Contact
- Negotiation
- Signed
- Rejected

Stages should eventually be configurable by workspace administrators.

## 19. AI Assistant

The AI Assistant is a future feature.

It must operate using available ScoutIQ data and tools.

Possible capabilities:

- Search players using natural language.
- Analyze a player.
- Compare players.
- Analyze a shortlist.
- Summarize scouting reports.
- Identify recruitment candidates based on criteria.
- Explain statistics.
- Summarize recruitment activity.

The AI must not fabricate statistics or claim to have accessed information it does not have.

When data is missing, the assistant must explicitly acknowledge it.

AI-generated conclusions should be grounded in available data.

AI should not be implemented before the core database, search, and recruitment workflows are sufficiently functional.

## 20. Dashboard

The dashboard is an Intelligence Dashboard.

It should prioritize:

- Recruitment insights
- Key metrics
- Discovery opportunities
- Shortlist activity
- Scouting activity
- Relevant alerts
- Quick actions

The dashboard must not be filled with meaningless metrics.

Every displayed metric must be backed by actual data or explicitly identified as synthetic demo data.

The dashboard layout should be fixed and organized rather than excessively customizable.

## 21. Notifications

Notifications may include:

- Assignment updates
- Scouting report updates
- Shortlist changes
- Recruitment pipeline updates
- Workspace activity

Notifications should support:

- Read
- Unread
- Mark as read
- Mark all as read
- Relevant navigation links

## 22. Workspace Roles

Initial roles:

- Club Admin
- Sporting Director
- Head Scout
- Scout
- Analyst
- Viewer

Permissions must be validated on the backend.

The platform should eventually support custom roles and permission configuration.

Do not build an overly complex permission system before the foundational workspace model is complete.

## 23. UI / UX Design System

ScoutIQ uses a premium dark football intelligence SaaS interface.

### Colors

- Background: #101827
- Secondary Background: #172235
- Card Background: #1E293B
- Accent: #10B981
- Primary Text: #F1F5F9
- Muted Text: #94A3B8
- Border: #334155

### Typography

- Geist for headings
- Inter for UI and data

### UI Principles

- Professional
- Minimal
- Analytical
- Premium
- Data-focused
- Consistent
- Responsive
- Accessible

Avoid:

- Excessive gradients
- Unnecessary animations
- Overly decorative UI
- Excessive rounded cards
- Excessive whitespace in analytical tables
- Unnecessary icons
- Fake data presented as real
- Generic dashboard templates

The interface should resemble a professional recruitment intelligence product.

## 24. Navigation

The main sidebar navigation should contain:

### Overview

- Dashboard

### Intelligence

- Player Database
- Discovery
- Player Comparison

### Scouting

- Assignments
- Scouting Reports

### Recruitment

- Shortlists
- Pipeline

### Workspace

- AI Assistant
- Notifications
- Settings

The sidebar should support collapsing and expanding.

Workspace identity should be visible.

## 25. Development Rules for AI Agents

When working on ScoutIQ:

1. Read PROJECT.md before starting a task.
2. Inspect the existing repository before modifying anything.
3. Do not rebuild existing functionality unnecessarily.
4. Do not overwrite files without understanding their purpose.
5. Work on one task at a time.
6. Do not implement the entire application in one operation.
7. Follow the established architecture.
8. Write maintainable and modular code.
9. Avoid unnecessary dependencies.
10. Validate inputs.
11. Handle errors properly.
12. Maintain consistent UI design.
13. Respect tenant isolation.
14. Never hardcode sensitive credentials.
15. Never fabricate real-world data.
16. Use synthetic data only when clearly identified.
17. Write tests for important functionality.
18. Explain important implementation decisions.
19. Explain which files were created or modified.
20. Explain how to run and test the implementation.
21. Do not proceed to the next major task without confirmation when working through a staged development process.

## 26. Development Workflow

Development should proceed incrementally.

### Phase 1 — Foundation

- Monorepo
- Frontend setup
- Backend setup
- PostgreSQL
- Docker
- Prisma
- Basic API structure

### Phase 2 — Workspace Foundation

- Authentication
- Users
- Workspaces
- Workspace membership
- Basic permissions
- Tenant isolation

### Phase 3 — Football Data Foundation

- Players
- Clubs
- Competitions
- Seasons
- Player positions
- Statistics
- Data sources

### Phase 4 — Player Intelligence

- Player database
- Search
- Filters
- Player profiles
- Statistics
- Ratings
- Percentiles

### Phase 5 — Discovery and Comparison

- Discovery
- Comparison
- Radar charts
- Player analysis

### Phase 6 — Scouting Workspace

- Shortlists
- Assignments
- Scouting reports
- Observations

### Phase 7 — Recruitment

- Recruitment pipeline
- Pipeline stages
- Activity history

### Phase 8 — AI

- AI Assistant
- Player analysis
- Shortlist analysis
- Natural language search

### Phase 9 — Administration

- Data management
- Imports
- Validation
- Data quality

### Phase 10 — Production

- Testing
- Security
- Performance
- Deployment
- Monitoring
- Backups

## 27. Current Development Strategy

ScoutIQ must initially focus on building a functional and reliable MVP.

The MVP priority is:

1. Project foundation.
2. Workspace foundation.
3. Player database.
4. Player search and filters.
5. Player profiles.
6. Statistics.
7. Player comparison.
8. Shortlists.
9. Scouting reports.
10. Recruitment pipeline.

Advanced AI, advanced recommendations, complex analytics, and sophisticated integrations should be postponed until the core platform is reliable.

## 28. Final Objective

Build ScoutIQ as a professional, scalable, data-driven football recruitment intelligence platform.

The product should provide real value to football recruitment teams through reliable data, structured scouting workflows, explainable analytics, intelligent player discovery, and effective collaboration.

Every implementation decision should contribute to this objective.

ScoutIQ is a long-term product. Build it carefully, incrementally, and with professional engineering standards.
 # 29. Multilingual Support (i18n)

ScoutIQ must be a fully multilingual platform supporting three languages from the beginning:

- English (en) — Default language.
- French (fr).
- Arabic (ar).

Internationalization must be implemented at the architectural level, not as a superficial UI feature.

### 29.1 Language Selection

Users must be able to change the application language from the interface.

The language selector must support:

- English
- Français
- العربية

The selected language should persist between sessions and preferably be associated with the authenticated user's preferences.

Unauthenticated users may use a persisted local language preference.

### 29.2 Internationalization Architecture

Implement a centralized translation system.

Do not hardcode interface text directly into components.

All user-facing interface text must be managed through translation dictionaries.

The translation architecture must be maintainable and scalable.

Organize translations into logical namespaces or sections, such as:

- Common
- Navigation
- Dashboard
- Players
- Discovery
- Comparison
- Shortlists
- Scouting
- Assignments
- Reports
- Recruitment
- Notifications
- Settings
- Authentication
- Validation
- Errors

Use a consistent translation key structure.

Avoid duplicating translation logic across components.

### 29.3 English

English is the default application language.

The English translation dictionary must serve as the baseline for all translation keys.

Any new user-facing feature must include its English translations and corresponding French and Arabic translations before being considered complete.

### 29.4 French

French must be fully supported.

The entire interface must be translated into natural and professional French appropriate for football recruitment, scouting, sports analytics, and SaaS software.

Avoid literal or machine-translated wording when football terminology requires a more natural expression.

### 29.5 Arabic

Arabic must be fully supported.

Arabic must use Right-to-Left (RTL) layout.

RTL must affect the application layout appropriately, including:

- Sidebar orientation.
- Navigation alignment.
- Text alignment.
- Breadcrumbs.
- Dropdown menus.
- Tables where appropriate.
- Direction-sensitive icons.
- Form layouts.
- Modal positioning where appropriate.
- Layout spacing.
- Navigation arrows.
- Pagination.
- Charts and visual components where direction is relevant.

Arabic must not be implemented simply by changing text alignment.

The application must support proper RTL layout at the document and component level.

Use the appropriate document direction:

- English: LTR
- French: LTR
- Arabic: RTL

### 29.6 Layout Direction

The application must dynamically change its direction based on the selected language.

When Arabic is selected:

- Set the document direction to RTL.
- Set the document language to Arabic.
- Ensure the layout supports RTL.
- Avoid manually reversing every component.
- Use direction-aware CSS where possible.
- Use logical CSS properties such as margin-inline, padding-inline, inset-inline-start and inset-inline-end.
- Ensure sidebar and navigation layouts are properly mirrored.
- Verify tables, charts, forms, menus, and dialogs.

When English or French is selected:

- Set the document direction to LTR.
- Restore the appropriate LTR layout.

Do not create separate frontend applications for Arabic, French, and English.

Use one application with dynamically managed internationalization and direction.

### 29.7 Translation Quality

All visible UI text must be translated.

This includes:

- Navigation labels.
- Buttons.
- Tooltips.
- Forms.
- Validation messages.
- Empty states.
- Loading states.
- Error messages.
- Notifications.
- Dialogs.
- Tables.
- Filters.
- Charts.
- Dashboard content.
- Settings.
- Authentication pages.

Do not leave untranslated interface elements.

Do not mix English, French, and Arabic in the same interface unless the content itself is a proper noun, football name, acronym, or intentionally language-independent value.

### 29.8 Data and Football Terminology

Football data itself must not automatically be translated.

Examples:

- Player names remain unchanged.
- Club names remain unchanged unless official localized names exist.
- Competition names must use official names or verified localized versions.
- Nationality names may be localized.
- Position labels may be localized.
- Statistical abbreviations must have clear localized explanations.
- Data sources must preserve their original identity.

The application must distinguish between:

1. UI translation.
2. Football terminology translation.
3. Actual football data.

These must not be confused.

### 29.9 Language Preferences

The application should eventually support user preferences for:

- Interface language.
- Date format.
- Time format.
- Number format.
- Units where applicable.

Language preferences should be managed independently of workspace permissions.

### 29.10 Multilingual Development Rules

AI coding agents must follow these rules:

1. Never hardcode visible UI text.
2. Every new UI feature must include English, French, and Arabic translations.
3. Arabic features must be tested in RTL.
4. French and English must be tested in LTR.
5. Missing translations must be handled safely.
6. Translation keys must remain consistent.
7. Do not use automatic translation as a substitute for properly written football terminology.
8. Do not break existing language support when implementing new features.
9. Use direction-aware layouts and CSS.
10. Internationalization is part of feature completion, not an optional future task.

### 29.11 Definition of Done for UI Features

A UI feature is not considered complete unless:

- It works in English.
- It works in French.
- It works in Arabic.
- RTL works correctly in Arabic.
- LTR works correctly in English and French.
- No visible hardcoded text is left untranslated.
- The layout is tested in all three languages.
