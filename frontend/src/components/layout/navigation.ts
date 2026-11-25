import type { LucideIcon } from "lucide-react";
import {
  Bot,
  Database,
  FileText,
  GitBranch,
  GitCompareArrows,
  LayoutDashboard,
  ListChecks,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n/types";

export type NavItemKey = keyof Dictionary["navigation"]["items"];
export type NavSectionKey = keyof Dictionary["navigation"]["sections"];

export interface NavItemConfig {
  key: NavItemKey;
  href: string;
  icon: LucideIcon;
  badge?: string;
  accentIcon?: boolean;
}

export interface NavSectionConfig {
  key: NavSectionKey;
  items: NavItemConfig[];
}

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
        key: "reports",
        href: "/reports",
        icon: FileText,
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
        badge: "Phase 8",
      },
    ],
  },
];
