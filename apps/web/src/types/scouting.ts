export type AccentTier = "emerald" | "cyan" | "amber" | "crimson";

export type PriorityLevel = "HIGH" | "MEDIUM" | "LOW";

export type RecommendationType =
  | "WATCH"
  | "SHORTLIST"
  | "RECOMMEND"
  | "REJECT";

export type BackendPipelineStage =
  | "IDENTIFIED"
  | "INITIAL_REVIEW"
  | "SCOUTING"
  | "SHORTLISTED"
  | "CONTACT"
  | "NEGOTIATION"
  | "SIGNED"
  | "REJECTED";

export interface DashboardMetrics {
  totalGlobalPlayersTracked: number;
  shortlistedCount: number;
  shortlistListsCount: number;
  reportsCount: number;
  pendingReviewReportsCount: number;
  activeAssignmentsCount: number;
  activePipelineCount: number;
}

export interface PipelineStageCount {
  stage: BackendPipelineStage;
  count: number;
}

export interface DashboardPlayerSeasonStat {
  minutesPlayed: number | null;
  scoutIqRating: number | null;
  per90Metrics: Record<string, number> | null;
  percentiles: Record<string, number | string> | null;
  sampleSizeSufficient: boolean;
}

export interface DashboardPlayerSummary {
  id: string;
  fullName: string;
  nationality: string;
  primaryPosition: string;
  dateOfBirth: string | null;
  isSynthetic: boolean;
  dataSource: string;
  currentClub: {
    id: string;
    name: string;
    shortName: string | null;
  } | null;
  seasonStats: DashboardPlayerSeasonStat[];
}

export interface TopPriorityPlayerEntry {
  shortlistId: string;
  shortlistName: string;
  priority: PriorityLevel;
  notes: string | null;
  player: DashboardPlayerSummary;
}

export interface DashboardRecentReport {
  id: string;
  playerId: string;
  matchContext: string | null;
  matchDate: string | null;
  minutesObserved: number | null;
  overallRating: number;
  recommendation: RecommendationType;
  isApproved: boolean;
  createdAt: string;
  overallAssessment: string | null;
  player: DashboardPlayerSummary;
  author: {
    id: string;
    fullName: string;
  };
}

export interface ScoutingDashboardResponse {
  workspaceId: string;
  metrics: DashboardMetrics;
  pipelineBreakdown: PipelineStageCount[];
  topPriorityPlayers: TopPriorityPlayerEntry[];
  recentReports: DashboardRecentReport[];
}
