export type Locale = "en" | "fr" | "ar";
export type Direction = "ltr" | "rtl";

export interface Dictionary {
  common: {
    brandName: string;
    brandSuffix: string;
    brandTagline: string;
    demoBadge: string;
    shellPreviewBadge: string;
    searchPlaceholder: string;
    shortcutSearch: string;
    collapseSidebar: string;
    expandSidebar: string;
    openMenu: string;
    closeMenu: string;
    newReport: string;
    notifications: string;
    language: string;
    awaitingData: string;
    noDataConnected: string;
    workspace: string;
    roleLabel: string;
    switchWorkspace: string;
    verifiedTokens: string;
    rtlSupported: string;
  };
  navigation: {
    sections: {
      overview: string;
      intelligence: string;
      scouting: string;
      recruitment: string;
      workspace: string;
    };
    items: {
      dashboard: string;
      players: string;
      compare: string;
      reports: string;
      shortlists: string;
      pipeline: string;
      assistant: string;
    };
    breadcrumbs: {
      root: string;
      module: string;
      current: string;
    };
  };
  topbar: {
    activeSeason: string;
    profileMenu: {
      account: string;
      workspaceSettings: string;
      signOut: string;
    };
  };
  dashboard: {
    title: string;
    subtitle: string;
    statusLabel: string;
    actions: {
      discoverPlayers: string;
      createShortlist: string;
      comparePlayers: string;
    };
    kpis: {
      indexedPlayers: { label: string; hint: string };
      activeShortlists: { label: string; hint: string };
      scoutingReports: { label: string; hint: string };
      pipelineTargets: { label: string; hint: string };
    };
    panels: {
      designVerification: {
        title: string;
        description: string;
        canvasToken: string;
        surfaceToken: string;
        primaryToken: string;
        typographyToken: string;
      };
      routeMap: {
        title: string;
        description: string;
        readyLabel: string;
        plannedLabel: string;
      };
    };
  };
}
