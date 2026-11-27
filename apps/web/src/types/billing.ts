export type PlanTier =
  | "SCOUT"
  | "AGENT"
  | "CLUB_STARTER"
  | "CLUB_PRO"
  | "CLUB_ENTERPRISE";

export type SelfServePlanTier = Exclude<PlanTier, "CLUB_ENTERPRISE">;

export type SubscriptionStatus =
  | "PENDING"
  | "ACTIVE"
  | "PAST_DUE"
  | "SUSPENDED"
  | "CANCELLED"
  | "EXPIRED";

export interface PlanLimits {
  maxMembers?: number | null;
  maxUsers?: number | null;
  maxPrivatePlayers?: number | null;
  maxShortlists?: number | null;
  maxShortlistPlayers?: number | null;
  maxPipelineEntries?: number | null;
  maxReportsPerYear?: number | null;
  maxAnnualReports?: number | null;
  maxAiRequestsPerMonth?: number | null;
  maxMonthlyAiRequests?: number | null;
  maxExportsPerYear?: number | null;
  maxAnnualDataExports?: number | null;
  maxComparePlayers?: number | null;
  canExportPdf?: boolean;
}

export interface PlanFeatures {
  csvImport?: boolean;
  aiAssistant?: boolean;
  pipelineKanban?: boolean;
  scoutingReports?: boolean;
  prioritySupport?: boolean;
  customIntegrations?: boolean;
}

export interface SubscriptionPlanDto {
  id: string;
  code: PlanTier;
  name: string;
  targetSegment: string;
  annualPriceEur: number | null;
  currency: string;
  billingPeriod: string;
  features: PlanFeatures;
  limits: PlanLimits;
  isActive: boolean;
  sortOrder: number;
}

export interface UsageMetricBucket {
  used: number;
  limit: number | null;
  resetsAt?: string;
}

export interface WorkspaceBillingResponse {
  subscription: {
    id: string;
    workspaceId: string;
    status: SubscriptionStatus;
    startDate: string;
    renewalDate: string;
    expiresAt: string;
    paymentStatus: string;
    externalRef: string | null;
  };
  plan: SubscriptionPlanDto;
  usage: {
    aiRequests: UsageMetricBucket;
    scoutingReports: UsageMetricBucket;
    dataExports: UsageMetricBucket;
    shortlists: UsageMetricBucket;
    shortlistPlayers: UsageMetricBucket;
    members: UsageMetricBucket;
    privatePlayers?: UsageMetricBucket;
  };
}

export interface WorkspaceUsageResponse {
  workspaceId: string;
  plan: {
    code: PlanTier | null;
    canonicalTier: "STARTER" | "PRO" | "ENTERPRISE";
    name: string;
    annualPriceEur: number | null;
    currency: string;
  };
  subscription: {
    status: SubscriptionStatus;
    isTrial: boolean;
    expiresAt: string | null;
    renewalDate: string | null;
  };
  limits: {
    maxMembers: number | null;
    maxPrivatePlayers: number | null;
    maxShortlists: number | null;
    maxComparePlayers: number | null;
    monthlyAiQueries: number | null;
    canExportPdf: boolean;
  };
  usage: {
    membersUsed: number;
    privatePlayersUsed: number;
    shortlistsUsed: number;
    aiQueriesUsedThisMonth: number;
    aiQuotaResetsAt: string;
    canExportPdf: boolean;
  };
}

export interface SubscriptionLimitErrorPayload {
  code: "SUBSCRIPTION_LIMIT_REACHED" | "PLAN_LIMIT_EXCEEDED";
  metric: string;
  currentUsage: number;
  limit: number;
  resetsAt: string | null;
  upgradeHint?: string;
  message: string;
}
