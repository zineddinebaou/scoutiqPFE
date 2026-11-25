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

export interface PlayerListItem {
  id: string;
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
