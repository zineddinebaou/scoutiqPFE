import type {
  AccentTier,
  ReportStatus,
  ScoutRecommendation,
} from "@/types/scouting";

export const ACCENT_TIER_STYLES: Record<
  AccentTier,
  {
    text: string;
    bgSoft: string;
    indicator: string;
    border: string;
  }
> = {
  emerald: {
    text: "text-signal-emerald",
    bgSoft: "bg-signal-emerald/12",
    indicator: "[&_[data-slot=progress-indicator]]:bg-signal-emerald",
    border: "border-signal-emerald/30",
  },
  cyan: {
    text: "text-signal-cyan",
    bgSoft: "bg-signal-cyan/12",
    indicator: "[&_[data-slot=progress-indicator]]:bg-signal-cyan",
    border: "border-signal-cyan/30",
  },
  amber: {
    text: "text-signal-amber",
    bgSoft: "bg-signal-amber/12",
    indicator: "[&_[data-slot=progress-indicator]]:bg-signal-amber",
    border: "border-signal-amber/30",
  },
  crimson: {
    text: "text-signal-crimson",
    bgSoft: "bg-signal-crimson/12",
    indicator: "[&_[data-slot=progress-indicator]]:bg-signal-crimson",
    border: "border-signal-crimson/30",
  },
};

export function getPercentileChipClass(percentile: number): string {
  if (percentile >= 90) {
    return "border-signal-emerald/30 bg-signal-emerald/12 text-signal-emerald";
  }
  if (percentile >= 75) {
    return "border-signal-cyan/30 bg-signal-cyan/12 text-signal-cyan";
  }
  if (percentile >= 50) {
    return "border-signal-amber/30 bg-signal-amber/12 text-signal-amber";
  }
  return "border-muted-foreground/20 bg-muted-foreground/10 text-muted-foreground";
}

export const RECOMMENDATION_BADGE_CLASSES: Record<ScoutRecommendation, string> = {
  Recommend: "border-signal-emerald/35 bg-signal-emerald/15 text-signal-emerald",
  Shortlist: "border-signal-cyan/35 bg-signal-cyan/15 text-signal-cyan",
  Watch: "border-signal-amber/35 bg-signal-amber/15 text-signal-amber",
  Reject: "border-signal-crimson/35 bg-signal-crimson/15 text-signal-crimson",
};

export const REPORT_STATUS_BADGE_CLASSES: Record<
  ReportStatus,
  { badge: string; dot: string }
> = {
  Approved: {
    badge: "border-signal-emerald/30 bg-signal-emerald/10 text-signal-emerald",
    dot: "bg-signal-emerald",
  },
  "Pending Review": {
    badge: "border-signal-amber/30 bg-signal-amber/10 text-signal-amber",
    dot: "bg-signal-amber",
  },
  Draft: {
    badge: "border-border bg-secondary text-muted-foreground",
    dot: "bg-muted-foreground",
  },
  Flagged: {
    badge: "border-signal-crimson/30 bg-signal-crimson/10 text-signal-crimson",
    dot: "bg-signal-crimson",
  },
};
