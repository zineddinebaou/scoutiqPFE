import type { Dictionary } from "../types";

export const en: Dictionary = {
  common: {
    brandName: "Scout",
    brandSuffix: "IQ",
    brandTagline: "Intelligence",
    demoBadge: "DEMO WORKSPACE",
    shellPreviewBadge: "FOUNDATION SHELL",
    searchPlaceholder: "Search players, shortlists, scouts...",
    shortcutSearch: "⌘K",
    collapseSidebar: "Collapse sidebar",
    expandSidebar: "Expand sidebar",
    openMenu: "Open navigation menu",
    closeMenu: "Close navigation menu",
    newReport: "New Report",
    notifications: "Notifications",
    language: "Language",
    awaitingData: "Awaiting backend data connection",
    noDataConnected: "No live dataset connected",
    workspace: "Demo Recruitment Club",
    roleLabel: "Sporting Director",
    switchWorkspace: "Switch club workspace",
    verifiedTokens: "Stitch Design Tokens Active",
    rtlSupported: "EN / FR / AR (RTL) Ready",
  },
  navigation: {
    sections: {
      overview: "Overview",
      intelligence: "Intelligence",
      scouting: "Scouting",
      recruitment: "Recruitment",
      workspace: "Workspace",
    },
    items: {
      dashboard: "Dashboard",
      players: "Player Database",
      compare: "Comparison",
      reports: "Scouting Reports",
      shortlists: "Shortlists",
      pipeline: "Recruitment Pipeline",
      assistant: "AI Assistant",
    },
    breadcrumbs: {
      root: "Recruitment",
      module: "Intelligence",
      current: "Dashboard",
    },
  },
  topbar: {
    activeSeason: "2025/26 Active Window",
    profileMenu: {
      account: "Account Profile",
      workspaceSettings: "Workspace Settings",
      signOut: "Sign Out",
    },
  },
  dashboard: {
    title: "Recruitment Intelligence",
    subtitle:
      "Application shell and design token verification workspace. Connect FastAPI endpoints in upcoming phases.",
    statusLabel: "SHELL VERIFICATION",
    actions: {
      discoverPlayers: "Player Database",
      createShortlist: "Shortlists",
      comparePlayers: "Compare",
    },
    kpis: {
      indexedPlayers: {
        label: "Indexed Players",
        hint: "Global player registry (Phase 3)",
      },
      activeShortlists: {
        label: "Club Shortlists",
        hint: "Tenant-isolated targets (Phase 6)",
      },
      scoutingReports: {
        label: "Scouting Reports",
        hint: "Structured evaluations (Phase 6)",
      },
      pipelineTargets: {
        label: "Pipeline Targets",
        hint: "Active recruitment stages (Phase 7)",
      },
    },
    panels: {
      designVerification: {
        title: "Design System & Token Verification",
        description:
          "Dark navy/charcoal surface hierarchy, Pitch Emerald primary signals, and Geist + Inter tabular typography.",
        canvasToken: "Canvas Base (#101827)",
        surfaceToken: "Card Surface (#1E293B)",
        primaryToken: "Pitch Emerald (#10B981)",
        typographyToken: "Geist / Inter (tnum)",
      },
      routeMap: {
        title: "MVP Navigation Architecture",
        description:
          "Core application routes wired inside AppShell. Pages are intentionally deferred until their corresponding backend phases.",
        readyLabel: "Active Shell",
        plannedLabel: "Route Slot",
      },
    },
  },
};
