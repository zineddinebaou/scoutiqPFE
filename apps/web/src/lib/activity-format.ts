import {
  Binoculars,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileDown,
  FileText,
  GitBranch,
  UserPlus,
} from "lucide-react";
import type { WorkspaceActivityAction } from "@/types/workspaces";

const KNOWN_ACTIONS = new Set<string>([
  "ASSIGNMENT_CREATED",
  "ASSIGNMENT_COMPLETED",
  "REPORT_CREATED",
  "MATCH_LOG_CREATED",
  "SCORECARD_CREATED",
  "LINEUP_SAVED",
  "PIPELINE_MOVED",
  "MEMBER_ADDED",
  "SUBSCRIPTION_UPDATED",
  "WORKSPACE_UPDATED",
  "DATA_EXPORTED",
]);

export function resolveActivityActionKey(
  actionType: WorkspaceActivityAction
): string {
  return KNOWN_ACTIONS.has(actionType) ? actionType : "DEFAULT";
}

export function getActivityBadgeStyle(actionType: WorkspaceActivityAction): {
  icon: typeof ClipboardList;
  colorClass: string;
} {
  switch (actionType) {
    case "ASSIGNMENT_CREATED":
      return {
        icon: ClipboardList,
        colorClass: "border-signal-cyan/35 bg-signal-cyan/12 text-signal-cyan",
      };
    case "ASSIGNMENT_COMPLETED":
      return {
        icon: CheckCircle2,
        colorClass:
          "border-signal-emerald/35 bg-signal-emerald/12 text-signal-emerald",
      };
    case "REPORT_CREATED":
      return {
        icon: FileText,
        colorClass:
          "border-signal-emerald/35 bg-signal-emerald/12 text-signal-emerald",
      };
    case "MATCH_LOG_CREATED":
    case "SCORECARD_CREATED":
    case "LINEUP_SAVED":
      return {
        icon: Binoculars,
        colorClass: "border-signal-cyan/35 bg-signal-cyan/12 text-signal-cyan",
      };
    case "PIPELINE_MOVED":
      return {
        icon: GitBranch,
        colorClass:
          "border-signal-amber/35 bg-signal-amber/12 text-signal-amber",
      };
    case "MEMBER_ADDED":
      return {
        icon: UserPlus,
        colorClass: "border-signal-cyan/35 bg-signal-cyan/12 text-signal-cyan",
      };
    case "SUBSCRIPTION_UPDATED":
      return {
        icon: CreditCard,
        colorClass:
          "border-signal-emerald/35 bg-signal-emerald/12 text-signal-emerald",
      };
    case "WORKSPACE_UPDATED":
      return {
        icon: Building2,
        colorClass: "border-signal-cyan/35 bg-signal-cyan/12 text-signal-cyan",
      };
    case "DATA_EXPORTED":
      return {
        icon: FileDown,
        colorClass: "border-signal-cyan/35 bg-signal-cyan/12 text-signal-cyan",
      };
    default:
      return {
        icon: ClipboardList,
        colorClass: "border-border bg-secondary text-muted-foreground",
      };
  }
}

export function formatRelativeActivityTime(
  isoDate: string,
  locale: string
): string {
  const diffSeconds = Math.round((new Date(isoDate).getTime() - Date.now()) / 1000);
  const absSeconds = Math.abs(diffSeconds);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

  if (absSeconds < 60) {
    return rtf.format(diffSeconds, "second");
  }
  const diffMinutes = Math.round(diffSeconds / 60);
  if (Math.abs(diffMinutes) < 60) {
    return rtf.format(diffMinutes, "minute");
  }
  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) {
    return rtf.format(diffHours, "hour");
  }
  const diffDays = Math.round(diffHours / 24);
  return rtf.format(diffDays, "day");
}
