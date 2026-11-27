export interface PlayerListClub {
  id: string;
  name: string;
  shortName: string | null;
  country: string;
  competition: {
    id: string;
    name: string;
    shortName: string | null;
  } | null;
}

export interface PlayerPer90Metrics {
  goalsPer90?: number;
  assistsPer90?: number;
  xgPer90?: number;
  xaPer90?: number;
  progressivePassesPer90?: number;
  progressiveCarriesPer90?: number;
  pressuresPer90?: number;
  interceptionsPer90?: number;
  tacklesWonPer90?: number;
  aerialWinPct?: number;
}

export interface PlayerLatestStat {
  id: string;
  seasonLabel: string;
  competitionName: string;
  appearances: number | null;
  starts: number | null;
  minutesPlayed: number | null;
  goals: number | null;
  assists: number | null;
  per90Metrics: PlayerPer90Metrics | null;
  percentiles: Record<string, number | string> | null;
  scoutIqRating: number | null;
  sampleSizeSufficient: boolean;
  dataConfidence: number | null;
}

export type PlayerScope = "GLOBAL_CATALOG" | "CLUB_PRIVATE";
export type PlayerScopeFilter = "ALL" | "GLOBAL" | "PRIVATE";
export type ContractStatusFilter = "ALL" | "EXPIRING_6M" | "FREE_AGENT";

export interface PlayerListItem {
  id: string;
  workspaceId?: string | null;
  scope?: PlayerScope;
  fullName: string;
  age: number | null;
  dateOfBirth: string | null;
  nationality: string;
  primaryPosition: string;
  secondaryPositions: string[];
  heightCm: number | null;
  preferredFoot: "LEFT" | "RIGHT" | "BOTH" | null;
  marketValueEur: number | null;
  contractExpiresAt: string | null;
  currentClub: PlayerListClub | null;
  latestStat: PlayerLatestStat | null;
  dataTransparency: {
    dataSource: string;
    sourceUrl: string | null;
    isSynthetic: boolean;
    dataConfidence: number | null;
    dataUpdatedAt: string | null;
  };
}

export interface PlayersListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PlayersListResponse {
  data: PlayerListItem[];
  meta: PlayersListMeta;
}

export type PlayerSortBy =
  | "scoutIqRating"
  | "minutesPlayed"
  | "age"
  | "fullName";

export interface PlayerFiltersState {
  search: string;
  position: string;
  scope: PlayerScopeFilter;
  contractStatus: ContractStatusFilter;
  maxAge: string;
  minMinutes: string;
  sortBy: PlayerSortBy;
  sortOrder: "asc" | "desc";
}

export interface WorkspaceShortlistSummary {
  id: string;
  name: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  playerCount: number;
}

export interface PlayerSeasonRawStats {
  appearances: number | null;
  starts: number | null;
  minutesPlayed: number | null;
  goals: number | null;
  assists: number | null;
  expectedGoals: number | null;
  expectedAssists: number | null;
  progressivePasses: number | null;
  progressiveCarries: number | null;
  pressures: number | null;
  interceptions: number | null;
  tacklesWon: number | null;
  aerialDuelsWon: number | null;
  aerialDuelsTotal: number | null;
}

export interface PlayerSeasonStatDetail {
  id: string;
  season: {
    id: string;
    label: string;
    isCurrent: boolean;
  };
  club: {
    id: string;
    name: string;
    shortName: string | null;
  };
  competition: {
    id: string;
    name: string;
    shortName: string | null;
  };
  rawStats: PlayerSeasonRawStats;
  per90Metrics: PlayerPer90Metrics | null;
  percentiles: Record<string, number | string> | null;
  scoutIqRating: number | null;
  sampleSizeSufficient: boolean;
  dataTransparency: {
    dataSource: string;
    isSynthetic: boolean;
    dataConfidence: number | null;
    updatedAt: string | null;
  };
}

export interface PlayerProfile extends PlayerListItem {
  imageUrl: string | null;
  seasonStats: PlayerSeasonStatDetail[];
}

export interface PlayerComparisonResponse {
  players: PlayerProfile[];
  comparisonContext: {
    count: number;
    minMinutesThreshold: number;
    hasLowSamplePlayer: boolean;
    positionsRepresented: string[];
  };
}

export type ScoutingRecommendation =
  | "WATCH"
  | "SHORTLIST"
  | "RECOMMEND"
  | "REJECT";

export interface PlayerScoutingReport {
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
  recommendation: ScoutingRecommendation;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    fullName: string;
    email: string;
  };
}

export interface CreateScoutingReportPayload {
  playerId: string;
  matchContext?: string;
  minutesObserved?: number;
  technicalRating?: number;
  tacticalRating?: number;
  physicalRating?: number;
  mentalRating?: number;
  overallRating?: number;
  strengths?: string;
  weaknesses?: string;
  overallAssessment?: string;
  recommendation: ScoutingRecommendation;
}

export type DiscoveryMetricKey =
  | "scoutIqRating"
  | "progressivePassesPer90"
  | "xgPlusXaPer90"
  | "tacklesPlusInterceptionsPer90";

export interface DiscoveryPlayerItem {
  id: string;
  workspaceId?: string | null;
  scope?: PlayerScope;
  fullName: string;
  age: number | null;
  nationality: string;
  primaryPosition: string;
  clubName: string | null;
  minutesPlayed: number;
  marketValueEur?: number | null;
  contractExpiresAt?: string | null;
  scoutIqRating: number | null;
  isSynthetic: boolean;
  highlightMetric: {
    key: DiscoveryMetricKey;
    value: number;
    per90: number | null;
  };
}

export interface SimilarPlayerMatch {
  id: string;
  workspaceId: string | null;
  scope: PlayerScope;
  fullName: string;
  age: number | null;
  nationality: string;
  primaryPosition: string;
  clubName: string | null;
  marketValueEur: number | null;
  contractExpiresAt: string | null;
  scoutIqRating: number | null;
  minutesPlayed: number | null;
  isSynthetic: boolean;
  similarityScore: number;
  marketValueDiffEur: number | null;
  ageDiff: number | null;
  isYounger: boolean;
  isLowerValue: boolean;
  isMoneyballBargain: boolean;
}

export interface SimilarPlayersResponse {
  target: {
    id: string;
    fullName: string;
    primaryPosition: string;
    age: number | null;
    marketValueEur: number | null;
    contractExpiresAt: string | null;
    scoutIqRating: number | null;
  };
  similarPlayers: SimilarPlayerMatch[];
}

export interface DiscoveryCohortsResponse {
  minMinutesThreshold: number;
  u21Talents: DiscoveryPlayerItem[];
  progressivePassers: DiscoveryPlayerItem[];
  clinicalAttackers: DiscoveryPlayerItem[];
  ballWinners: DiscoveryPlayerItem[];
}
