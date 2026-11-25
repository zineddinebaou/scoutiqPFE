import type {
  AccentTier,
  BackendPipelineStage,
  PriorityLevel,
  RecommendationType,
} from "@/types/scouting";

export const ACCENT_TIER_STYLES: Record<
  AccentTier,
  {
    text: string;
    bgSoft: string;
    bgSolid: string;
    indicator: string;
    border: string;
  }
> = {
  emerald: {
    text: "text-signal-emerald",
    bgSoft: "bg-signal-emerald/12",
    bgSolid: "bg-signal-emerald",
    indicator: "[&_[data-slot=progress-indicator]]:bg-signal-emerald",
    border: "border-signal-emerald/30",
  },
  cyan: {
    text: "text-signal-cyan",
    bgSoft: "bg-signal-cyan/12",
    bgSolid: "bg-signal-cyan",
    indicator: "[&_[data-slot=progress-indicator]]:bg-signal-cyan",
    border: "border-signal-cyan/30",
  },
  amber: {
    text: "text-signal-amber",
    bgSoft: "bg-signal-amber/12",
    bgSolid: "bg-signal-amber",
    indicator: "[&_[data-slot=progress-indicator]]:bg-signal-amber",
    border: "border-signal-amber/30",
  },
  crimson: {
    text: "text-signal-crimson",
    bgSoft: "bg-signal-crimson/12",
    bgSolid: "bg-signal-crimson",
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

export const RECOMMENDATION_BADGE_CLASSES: Record<RecommendationType, string> = {
  RECOMMEND: "border-signal-emerald/35 bg-signal-emerald/15 text-signal-emerald",
  SHORTLIST: "border-signal-cyan/35 bg-signal-cyan/15 text-signal-cyan",
  WATCH: "border-signal-amber/35 bg-signal-amber/15 text-signal-amber",
  REJECT: "border-signal-crimson/35 bg-signal-crimson/15 text-signal-crimson",
};

export const PRIORITY_BADGE_CLASSES: Record<PriorityLevel, string> = {
  HIGH: "border-signal-emerald/35 bg-signal-emerald/12 text-signal-emerald",
  MEDIUM: "border-signal-cyan/35 bg-signal-cyan/12 text-signal-cyan",
  LOW: "border-border bg-card text-muted-foreground",
};

export const PIPELINE_STAGE_TIER: Record<BackendPipelineStage, AccentTier> = {
  IDENTIFIED: "cyan",
  INITIAL_REVIEW: "cyan",
  SCOUTING: "amber",
  SHORTLISTED: "emerald",
  CONTACT: "emerald",
  NEGOTIATION: "amber",
  SIGNED: "emerald",
  REJECTED: "crimson",
};
