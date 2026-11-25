import type {
  PlayerPer90Metrics,
  PlayerSeasonStatDetail,
  ScoutingRecommendation,
} from "@/types/players";

export const COMPARISON_COLORS = [
  "#10B981",
  "#38BDF8",
  "#F59E0B",
  "#A855F7",
] as const;

export const RADAR_METRIC_KEYS = [
  "goalsPer90",
  "xgPer90",
  "assistsPer90",
  "xaPer90",
  "progressivePassesPer90",
  "progressiveCarriesPer90",
  "tacklesWonPer90",
  "interceptionsPer90",
  "aerialWinPct",
] as const;

export type RadarMetricKey = (typeof RADAR_METRIC_KEYS)[number];

export type Per90MetricKey = keyof PlayerPer90Metrics;

export interface StatDefinition {
  per90Key: Per90MetricKey;
  rawLabelKey: string;
  category: "attacking" | "progression" | "defending" | "duels";
  isPercent?: boolean;
}

export const STAT_DEFINITIONS: StatDefinition[] = [
  { per90Key: "goalsPer90", rawLabelKey: "goals", category: "attacking" },
  {
    per90Key: "xgPer90",
    rawLabelKey: "expectedGoals",
    category: "attacking",
  },
  { per90Key: "assistsPer90", rawLabelKey: "assists", category: "attacking" },
  {
    per90Key: "xaPer90",
    rawLabelKey: "expectedAssists",
    category: "attacking",
  },
  {
    per90Key: "progressivePassesPer90",
    rawLabelKey: "progressivePasses",
    category: "progression",
  },
  {
    per90Key: "progressiveCarriesPer90",
    rawLabelKey: "progressiveCarries",
    category: "progression",
  },
  {
    per90Key: "tacklesWonPer90",
    rawLabelKey: "tacklesWon",
    category: "defending",
  },
  {
    per90Key: "interceptionsPer90",
    rawLabelKey: "interceptions",
    category: "defending",
  },
  {
    per90Key: "pressuresPer90",
    rawLabelKey: "pressures",
    category: "defending",
  },
  {
    per90Key: "aerialWinPct",
    rawLabelKey: "aerialDuels",
    category: "duels",
    isPercent: true,
  },
];

export const KEY_OVERVIEW_METRICS: Per90MetricKey[] = [
  "goalsPer90",
  "xgPer90",
  "assistsPer90",
  "progressivePassesPer90",
  "tacklesWonPer90",
  "aerialWinPct",
];

export function getNumericPercentile(
  percentiles: Record<string, number | string> | null | undefined,
  key: string
): number | null {
  if (!percentiles) return null;
  const raw = percentiles[key];
  if (typeof raw !== "number" || Number.isNaN(raw)) return null;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function getPeerGroup(
  percentiles: Record<string, number | string> | null | undefined
): string | null {
  if (!percentiles) return null;
  const raw = percentiles.peerGroup;
  return typeof raw === "string" && raw.length > 0 ? raw : null;
}

export function formatRawStatValue(
  stat: PlayerSeasonStatDetail,
  per90Key: Per90MetricKey
): string {
  const r = stat.rawStats;
  switch (per90Key) {
    case "goalsPer90":
      return r.goals !== null ? String(r.goals) : "—";
    case "xgPer90":
      return r.expectedGoals !== null ? r.expectedGoals.toFixed(2) : "—";
    case "assistsPer90":
      return r.assists !== null ? String(r.assists) : "—";
    case "xaPer90":
      return r.expectedAssists !== null ? r.expectedAssists.toFixed(2) : "—";
    case "progressivePassesPer90":
      return r.progressivePasses !== null ? String(r.progressivePasses) : "—";
    case "progressiveCarriesPer90":
      return r.progressiveCarries !== null ? String(r.progressiveCarries) : "—";
    case "tacklesWonPer90":
      return r.tacklesWon !== null ? String(r.tacklesWon) : "—";
    case "interceptionsPer90":
      return r.interceptions !== null ? String(r.interceptions) : "—";
    case "pressuresPer90":
      return r.pressures !== null ? String(r.pressures) : "—";
    case "aerialWinPct":
      if (r.aerialDuelsWon === null || r.aerialDuelsTotal === null) return "—";
      return `${r.aerialDuelsWon} / ${r.aerialDuelsTotal}`;
    default:
      return "—";
  }
}

export function formatPer90MetricValue(
  value: number | null | undefined,
  isPercent?: boolean
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return isPercent ? `${value.toFixed(1)}%` : value.toFixed(2);
}

export function getRatingBadgeClass(rating: number | null): string {
  if (rating === null) {
    return "border-border bg-secondary text-muted-foreground";
  }
  if (rating >= 85) {
    return "border-signal-emerald/35 bg-signal-emerald/15 text-signal-emerald";
  }
  if (rating >= 75) {
    return "border-signal-cyan/35 bg-signal-cyan/15 text-signal-cyan";
  }
  return "border-signal-amber/35 bg-signal-amber/15 text-signal-amber";
}

export function getRecommendationBadgeClass(
  rec: ScoutingRecommendation
): string {
  switch (rec) {
    case "RECOMMEND":
      return "border-signal-emerald/40 bg-signal-emerald/15 text-signal-emerald";
    case "SHORTLIST":
      return "border-signal-cyan/40 bg-signal-cyan/15 text-signal-cyan";
    case "WATCH":
      return "border-signal-amber/40 bg-signal-amber/15 text-signal-amber";
    case "REJECT":
      return "border-signal-crimson/40 bg-signal-crimson/15 text-signal-crimson";
  }
}

export function getPercentileBarColor(pct: number | null): string {
  if (pct === null) return "bg-muted-foreground/30";
  if (pct >= 80) return "bg-signal-emerald";
  if (pct >= 60) return "bg-signal-cyan";
  if (pct >= 40) return "bg-signal-amber";
  return "bg-signal-crimson";
}

export interface RadarSeriesInput {
  id: string;
  name: string;
  color: string;
  percentiles: Record<string, number | string> | null | undefined;
}

export type RadarDatum = {
  metricKey: RadarMetricKey;
  axisLabel: string;
} & Record<string, string | number | boolean>;

export function buildRadarData(
  series: RadarSeriesInput[],
  labels: Record<RadarMetricKey, string>
): RadarDatum[] {
  return RADAR_METRIC_KEYS.map((metricKey) => {
    const row: RadarDatum = {
      metricKey,
      axisLabel: labels[metricKey],
    };
    for (const player of series) {
      const val = getNumericPercentile(player.percentiles, metricKey);
      row[player.id] = val ?? 0;
      row[`${player.id}__missing`] = val === null;
    }
    return row;
  });
}
