export type DataOrigin = "SYNTHETIC" | "VERIFIED";

export type AccentTier = "emerald" | "cyan" | "amber" | "crimson";

export type PlayerPosition =
  | "CB"
  | "CDM"
  | "CM"
  | "RW"
  | "LW"
  | "LB"
  | "RB"
  | "ST";

export type ScoutRecommendation =
  | "Shortlist"
  | "Watch"
  | "Recommend"
  | "Reject";

export type ReportStatus =
  | "Approved"
  | "Pending Review"
  | "Draft"
  | "Flagged";

export type PipelineStageKey =
  | "discovered"
  | "initial_review"
  | "watching"
  | "shortlisted"
  | "recommended";

export type KpiKey =
  | "playersTracked"
  | "shortlistedTargets"
  | "activeAssignments"
  | "reportsAwaitingReview";

export type PlayerRoleKey =
  | "deepLyingPlaymaker"
  | "ballPlayingCb"
  | "invertedWinger"
  | "attackingFullBack"
  | "boxToBox";

export type MetricCodeKey =
  | "progPassesPer90"
  | "interceptionsPer90"
  | "aerialWinPct"
  | "progCarriesPer90"
  | "xaPer90"
  | "takeOnsPer90"
  | "finalThirdEntriesPer90"
  | "crossAccPct"
  | "pressuresPer90"
  | "duelsWonPct";

export interface DashboardKpi {
  key: KpiKey;
  value: number;
  targetOrCap: number;
  progressPercent: number;
  deltaCount: number;
  accentTier: AccentTier;
}

export interface PipelineStageSummary {
  key: PipelineStageKey;
  count: number;
  sharePercent: number;
  avgScoutRating: number | null;
  accentTier: AccentTier;
}

export interface PriorityTarget {
  id: string;
  name: string;
  age: number;
  nationalityCode: string;
  club: string;
  league: string;
  position: PlayerPosition;
  roleKey: PlayerRoleKey;
  scoutIqRating: number;
  primaryMetricKey: MetricCodeKey;
  primaryMetricValue: string;
  primaryMetricPercentile: number;
  secondaryMetricKey: MetricCodeKey;
  secondaryMetricValue: string;
  secondaryMetricPercentile: number;
  minutesPlayed: number;
  recommendation: ScoutRecommendation;
  isSynthetic: boolean;
}

export interface RecentScoutingReport {
  id: string;
  playerId: string;
  playerName: string;
  club: string;
  position: PlayerPosition;
  matchContext: string;
  scoutName: string;
  scoutInitials: string;
  reportDate: string;
  overallRating: number;
  minutesObserved: number;
  recommendation: ScoutRecommendation;
  status: ReportStatus;
  isSynthetic: boolean;
}

export interface ClubDashboardSnapshot {
  seasonWindow: string;
  dataOrigin: DataOrigin;
  isSynthetic: boolean;
  kpis: DashboardKpi[];
  pipelineStages: PipelineStageSummary[];
  priorityTargets: PriorityTarget[];
  recentReports: RecentScoutingReport[];
}
