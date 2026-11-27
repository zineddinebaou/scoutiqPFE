import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bell,
  Binoculars,
  Bot,
  ClipboardCheck,
  ClipboardList,
  Compass,
  CreditCard,
  Database,
  FileText,
  GitBranch,
  GitCompareArrows,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  Settings,
  Users,
} from "lucide-react";
import type { WorkspaceRole } from "@/lib/auth-storage";

export type NavSectionKey =
  | "overview"
  | "intelligence"
  | "scouting"
  | "recruitment"
  | "workspace";

export type NavItemKey =
  | "dashboard"
  | "players"
  | "discovery"
  | "compare"
  | "assignments"
  | "reports"
  | "matchLogs"
  | "liveScout"
  | "analytics"
  | "shortlists"
  | "pipeline"
  | "lineup"
  | "assistant"
  | "notifications"
  | "team"
  | "billing"
  | "settings";

export type NavBadgeKey = "assignmentsCount" | "phaseEight" | "notificationsCount";

export interface NavItemConfig {
  key: NavItemKey;
  href: string;
  icon: LucideIcon;
  badgeKey?: NavBadgeKey;
  accentIcon?: boolean;
  allowedRoles?: readonly WorkspaceRole[];
}

export const DEPARTMENT_ANALYTICS_ROLES: readonly WorkspaceRole[] = [
  "CLUB_ADMIN",
  "SPORTING_DIRECTOR",
  "HEAD_SCOUT",
  "ANALYST",
];

export interface NavSectionConfig {
  key: NavSectionKey;
  items: NavItemConfig[];
}

/**
 * Canonical 5-group Sidebar Navigation from PROJECT.md §24.
 */
export const NAV_SECTIONS: NavSectionConfig[] = [
  {
    key: "overview",
    items: [
      {
        key: "dashboard",
        href: "/",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    key: "intelligence",
    items: [
      {
        key: "players",
        href: "/players",
        icon: Database,
      },
      {
        key: "discovery",
        href: "/discovery",
        icon: Compass,
      },
      {
        key: "compare",
        href: "/compare",
        icon: GitCompareArrows,
      },
    ],
  },
  {
    key: "scouting",
    items: [
      {
        key: "assignments",
        href: "/assignments",
        icon: ClipboardList,
        badgeKey: "assignmentsCount",
      },
      {
        key: "reports",
        href: "/reports",
        icon: FileText,
      },
      {
        key: "matchLogs",
        href: "/match-logs",
        icon: Binoculars,
      },
      {
        key: "liveScout",
        href: "/live-scout",
        icon: ClipboardCheck,
      },
      {
        key: "analytics",
        href: "/analytics",
        icon: BarChart3,
        allowedRoles: DEPARTMENT_ANALYTICS_ROLES,
      },
    ],
  },
  {
    key: "recruitment",
    items: [
      {
        key: "shortlists",
        href: "/shortlists",
        icon: ListChecks,
      },
      {
        key: "pipeline",
        href: "/pipeline",
        icon: GitBranch,
      },
      {
        key: "lineup",
        href: "/lineup",
        icon: LayoutGrid,
      },
    ],
  },
  {
    key: "workspace",
    items: [
      {
        key: "assistant",
        href: "/assistant",
        icon: Bot,
        accentIcon: true,
        badgeKey: "phaseEight",
      },
      {
        key: "notifications",
        href: "/notifications",
        icon: Bell,
        badgeKey: "notificationsCount",
      },
      {
        key: "team",
        href: "/team",
        icon: Users,
      },
      {
        key: "billing",
        href: "/billing",
        icon: CreditCard,
      },
      {
        key: "settings",
        href: "/settings",
        icon: Settings,
      },
    ],
  },
];
