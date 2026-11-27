import type { PlanTier, SubscriptionStatus } from "./billing";

export interface AdminOverviewPlanRow {
  code: PlanTier;
  name: string;
  annualPriceEur: number | null;
  activeCount: number;
  revenueEur: number;
}

export interface AdminOverviewResponse {
  totalWorkspaces: number;
  activeSubscriptions: number;
  inactiveSubscriptions: number;
  trialOrPendingWorkspaces?: number;
  arr: number;
  annualRecurringRevenue?: number;
  currency: string;
  totalPlayers: number;
  totalGlobalPlayers?: number;
  totalPrivatePlayers?: number;
  totalUsers: number;
  planBreakdown: AdminOverviewPlanRow[];
}

export type AdminPlayerScopeFilter = "ALL" | "GLOBAL" | "PRIVATE";

export interface AdminWorkspaceItem {
  id: string;
  name: string;
  slug: string;
  country: string | null;
  league: string | null;
  isSynthetic: boolean;
  createdAt: string;
  memberCount: number;
  owner: {
    id: string;
    fullName: string;
    email: string;
    role: string;
  } | null;
  subscription: {
    id: string;
    status: SubscriptionStatus;
    planCode: PlanTier;
    planName: string;
    annualPriceEur: number | null;
    currency: string;
    startDate: string;
    renewalDate: string;
    expiresAt: string;
    paymentStatus: string;
  } | null;
}

export interface UpdateWorkspaceSubscriptionPayload {
  planCode?: PlanTier;
  status?: SubscriptionStatus;
  expiresAt?: string;
  paymentStatus?: string;
}

export interface AdminPlayerItem {
  id: string;
  workspaceId?: string | null;
  workspaceName?: string | null;
  scope?: string;
  fullName: string;
  age: number | null;
  nationality: string;
  primaryPosition: string;
  secondaryPositions: string[];
  heightCm: number | null;
  preferredFoot: "LEFT" | "RIGHT" | "BOTH" | null;
  marketValueEur: number | null;
  dataSource: string;
  isSynthetic: boolean;
  clubId: string | null;
  clubName: string | null;
  leagueName: string | null;
  latestStat: {
    id: string;
    seasonLabel: string;
    minutesPlayed: number | null;
    goals: number | null;
    assists: number | null;
    expectedGoals: number | null;
    expectedAssists: number | null;
    progressivePasses: number | null;
    tacklesWon: number | null;
    interceptions: number | null;
    scoutIqRating: number | null;
    per90Metrics: Record<string, number> | null;
  } | null;
  updatedAt: string;
}

export interface AdminPlayersResponse {
  data: AdminPlayerItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface UpsertAdminPlayerPayload {
  fullName: string;
  age?: number;
  nationality: string;
  primaryPosition: string;
  heightCm?: number;
  preferredFoot?: "LEFT" | "RIGHT" | "BOTH";
  clubName?: string;
  leagueName?: string;
  country?: string;
  marketValueEur?: number;
  dataSource?: string;
  isSynthetic?: boolean;
  seasonLabel?: string;
  minutesPlayed?: number;
  scoutIqRating?: number;
  goalsPer90?: number;
  assistsPer90?: number;
  xgPer90?: number;
  xaPer90?: number;
  progressivePassesPer90?: number;
  tacklesWonPer90?: number;
  interceptionsPer90?: number;
}

export interface AdminGlobalCsvImportError {
  row: number;
  fullName?: string;
  message: string;
}

export interface AdminGlobalCsvImportResult {
  totalRows: number;
  created: number;
  updated: number;
  skipped: number;
  errors: AdminGlobalCsvImportError[];
}
