import type { Dictionary } from "../types";

export const fr: Dictionary = {
  common: {
    brandName: "Scout",
    brandSuffix: "IQ",
    brandTagline: "Intelligence",
    demoBadge: "ESPACE DÉMO",
    shellPreviewBadge: "SOCLE INTERFACE",
    searchPlaceholder: "Rechercher joueurs, shortlists, recruteurs...",
    shortcutSearch: "⌘K",
    collapseSidebar: "Réduire la barre latérale",
    expandSidebar: "Développer la barre latérale",
    openMenu: "Ouvrir le menu de navigation",
    closeMenu: "Fermer le menu de navigation",
    newReport: "Nouveau rapport",
    notifications: "Notifications",
    language: "Langue",
    awaitingData: "En attente de connexion aux données backend",
    noDataConnected: "Aucune source de données connectée",
    workspace: "Club Recrutement Démo",
    roleLabel: "Directeur Sportif",
    switchWorkspace: "Changer d'espace club",
    verifiedTokens: "Jetons Stitch actifs",
    rtlSupported: "EN / FR / AR (RTL) prêt",
  },
  navigation: {
    sections: {
      overview: "Vue d'ensemble",
      intelligence: "Intelligence",
      scouting: "Supervision",
      recruitment: "Recrutement",
      workspace: "Espace",
    },
    items: {
      dashboard: "Tableau de bord",
      players: "Base de joueurs",
      compare: "Comparaison",
      reports: "Rapports de scouting",
      shortlists: "Shortlists",
      pipeline: "Pipeline de recrutement",
      assistant: "Assistant IA",
    },
    breadcrumbs: {
      root: "Recrutement",
      module: "Intelligence",
      current: "Tableau de bord",
    },
  },
  topbar: {
    activeSeason: "Mercato actif 2025/26",
    profileMenu: {
      account: "Profil utilisateur",
      workspaceSettings: "Paramètres de l'espace",
      signOut: "Déconnexion",
    },
  },
  dashboard: {
    title: "Intelligence de Recrutement",
    subtitle:
      "Socle applicatif et vérification du système de design. Les endpoints FastAPI seront connectés dans les prochaines phases.",
    statusLabel: "VÉRIFICATION SOCLE",
    actions: {
      discoverPlayers: "Base de joueurs",
      createShortlist: "Shortlists",
      comparePlayers: "Comparer",
    },
    kpis: {
      indexedPlayers: {
        label: "Joueurs indexés",
        hint: "Référentiel global (Phase 3)",
      },
      activeShortlists: {
        label: "Shortlists du club",
        hint: "Cibles isolées par club (Phase 6)",
      },
      scoutingReports: {
        label: "Rapports de scouting",
        hint: "Évaluations structurées (Phase 6)",
      },
      pipelineTargets: {
        label: "Cibles en pipeline",
        hint: "Étapes de recrutement (Phase 7)",
      },
    },
    panels: {
      designVerification: {
        title: "Vérification du Design System",
        description:
          "Hiérarchie sombre ardoise/marine, accents Pitch Émeraude et typographie tabulaire Geist + Inter.",
        canvasToken: "Fond principal (#101827)",
        surfaceToken: "Surface carte (#1E293B)",
        primaryToken: "Pitch Émeraude (#10B981)",
        typographyToken: "Geist / Inter (tnum)",
      },
      routeMap: {
        title: "Architecture de navigation MVP",
        description:
          "Routes principales intégrées dans AppShell. Les vues complètes seront développées avec leurs phases dédiées.",
        readyLabel: "Socle actif",
        plannedLabel: "Emplacement",
      },
    },
  },
};
