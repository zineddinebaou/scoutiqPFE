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
  marketValueEur?: number | null;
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

export interface ShortlistPlayerEntry {
  id: string;
  workspaceId: string;
  shortlistId: string;
  playerId: string;
  priority: PriorityLevel;
  notes: string | null;
  addedAt: string;
  player: DashboardPlayerSummary;
}

export interface WorkspaceShortlist {
  id: string;
  workspaceId: string;
  createdById: string;
  name: string;
  description: string | null;
  priority: PriorityLevel;
  createdAt: string;
  updatedAt: string;
  playerCount: number;
  createdBy: {
    id: string;
    fullName: string;
    email: string;
  };
  players: ShortlistPlayerEntry[];
}

export interface CreateShortlistPayload {
  name: string;
  description?: string;
  priority: PriorityLevel;
}

export interface WorkspaceScoutingReport {
  id: string;
  workspaceId: string;
  playerId: string;
  authorId: string;
  assignmentId: string | null;
  matchContext: string | null;
  matchDate: string | null;
  minutesObserved: number | null;
  technicalRating: number | null;
  tacticalRating: number | null;
  physicalRating: number | null;
  mentalRating: number | null;
  overallRating: number;
  strengths: string | null;
  weaknesses: string | null;
  summary: string | null;
  overallAssessment: string | null;
  recommendation: RecommendationType;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
  player: DashboardPlayerSummary;
  author: {
    id: string;
    fullName: string;
    email: string;
  };
}

export interface WorkspacePipelineEntry {
  id: string;
  workspaceId: string;
  playerId: string;
  stage: BackendPipelineStage;
  priority: PriorityLevel;
  assignedScoutId: string | null;
  notes: string | null;
  stageUpdatedAt: string;
  createdAt: string;
  updatedAt: string;
  player: DashboardPlayerSummary;
  assignedScout: {
    id: string;
    fullName: string;
    email: string;
  } | null;
}

export interface UpdatePipelineStagePayload {
  stage: BackendPipelineStage;
  priority?: PriorityLevel;
  notes?: string;
}

export type AssignmentStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface WorkspaceScoutingAssignment {
  id: string;
  workspaceId: string;
  playerId: string;
  assignedToUserId: string;
  assignedByUserId: string;
  title: string;
  notes: string | null;
  priority: PriorityLevel;
  status: AssignmentStatus;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  player: DashboardPlayerSummary;
  assignedTo: {
    id: string;
    fullName: string;
    email: string;
  };
  assignedBy: {
    id: string;
    fullName: string;
    email: string;
  };
}

export interface CreateAssignmentPayload {
  playerId: string;
  assignedToUserId: string;
  title: string;
  notes?: string;
  priority: PriorityLevel;
  dueDate?: string;
}

export type MatchVenue = "HOME" | "AWAY" | "NEUTRAL";

export type ScoutingMode = "LIVE_STADIUM" | "VIDEO_ANALYSIS";

export interface MatchScoutingLogItem {
  id: string;
  workspaceId: string;
  playerId: string;
  scoutUserId: string;
  opponent: string;
  competition: string;
  matchDate: string;
  venue: MatchVenue;
  scoutingMode: ScoutingMode;
  minutesPlayed: number;
  startedMatch: boolean;
  matchRating: number;
  tacticalNotes: string;
  createdAt: string;
  updatedAt: string;
  player: {
    id: string;
    fullName: string;
    primaryPosition: string;
    clubName: string | null;
    isSynthetic: boolean;
  };
  scout: {
    id: string;
    fullName: string;
  };
}

export interface CreateMatchLogPayload {
  playerId: string;
  opponent: string;
  competition: string;
  matchDate: string;
  venue: MatchVenue;
  scoutingMode: ScoutingMode;
  minutesPlayed: number;
  startedMatch: boolean;
  matchRating: number;
  tacticalNotes: string;
}

export type ScorecardVerdict = "SIGN" | "MONITOR" | "PASS";

export interface MatchScorecardItem {
  id: string;
  workspaceId: string;
  playerId: string;
  authorId: string;
  matchTitle: string;
  opponent: string;
  matchDate: string;
  minutesObserved: number;
  technicalRating: number;
  tacticalRating: number;
  physicalRating: number;
  mentalRating: number;
  overallRating: number;
  strengths: string;
  weaknesses: string;
  verdict: ScorecardVerdict;
  createdAt: string;
  player: {
    id: string;
    fullName: string;
    primaryPosition: string;
    clubName: string | null;
    isSynthetic: boolean;
  };
  author: {
    id: string;
    fullName: string;
  };
}

export interface CreateMatchScorecardPayload {
  playerId: string;
  matchTitle: string;
  opponent: string;
  matchDate: string;
  minutesObserved: number;
  technicalRating: number;
  tacticalRating: number;
  physicalRating: number;
  mentalRating: number;
  overallRating?: number;
  strengths: string;
  weaknesses: string;
  verdict: ScorecardVerdict;
}

export type TacticalFormation =
  | "4-3-3"
  | "4-2-3-1"
  | "3-5-2"
  | "4-4-2"
  | "3-4-3"
  | "4-1-4-1"
  | "5-3-2"
  | "4-3-2-1";

export interface TacticalSlotPlayerSummary {
  id: string;
  fullName: string;
  primaryPosition: string;
  clubName: string | null;
  marketValueEur: number | null;
  scoutIqRating: number | null;
  contractExpiresAt: string | null;
  isSynthetic: boolean;
}

export interface TacticalSlotEntry {
  primaryPlayerId: string | null;
  backupPlayerId: string | null;
  primaryPlayer: TacticalSlotPlayerSummary | null;
  backupPlayer: TacticalSlotPlayerSummary | null;
}

export interface TacticalLineupItem {
  id: string;
  workspaceId: string;
  name: string;
  formation: TacticalFormation;
  slots: Record<string, TacticalSlotEntry>;
  createdBy: {
    id: string;
    fullName: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SaveTacticalLineupPayload {
  id?: string;
  name: string;
  formation: TacticalFormation;
  slots: Record<
    string,
    { primaryPlayerId: string | null; backupPlayerId: string | null }
  >;
}
