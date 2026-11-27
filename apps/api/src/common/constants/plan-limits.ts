import { PlanTier, SubscriptionStatus } from '@prisma/client';

export type CanonicalPlanTier = 'STARTER' | 'PRO' | 'ENTERPRISE';

export interface PlanQuotaLimits {
  maxMembers: number | null;
  maxPrivatePlayers: number | null;
  maxShortlists: number | null;
  maxComparePlayers: number | null;
  monthlyAiQueries: number | null;
  canExportPdf: boolean;
}

export const TRIAL_WINDOW_DAYS = 14;

/**
 * Centralized B2B commercial tier quota limits (`STARTER`, `PRO`, `ENTERPRISE`).
 */
export const PLAN_LIMITS: Record<CanonicalPlanTier, PlanQuotaLimits> = {
  STARTER: {
    maxMembers: 3,
    maxPrivatePlayers: 50,
    maxShortlists: 3,
    maxComparePlayers: 2,
    monthlyAiQueries: 50,
    canExportPdf: false,
  },
  PRO: {
    maxMembers: 15,
    maxPrivatePlayers: 500,
    maxShortlists: null,
    maxComparePlayers: 4,
    monthlyAiQueries: 500,
    canExportPdf: true,
  },
  ENTERPRISE: {
    maxMembers: null,
    maxPrivatePlayers: null,
    maxShortlists: null,
    maxComparePlayers: null,
    monthlyAiQueries: null,
    canExportPdf: true,
  },
};

export function toCanonicalPlanTier(
  planCode?: string | null,
): CanonicalPlanTier {
  switch (planCode) {
    case PlanTier.CLUB_ENTERPRISE:
    case 'ENTERPRISE':
      return 'ENTERPRISE';
    case PlanTier.CLUB_PRO:
    case PlanTier.AGENT:
    case 'PRO':
      return 'PRO';
    case PlanTier.CLUB_STARTER:
    case PlanTier.SCOUT:
    case 'STARTER':
    default:
      return 'STARTER';
  }
}

export function isWithinTrialWindow(
  status: SubscriptionStatus,
  startDate: Date,
  expiresAt: Date,
  now = new Date(),
): boolean {
  if (status !== SubscriptionStatus.PENDING) {
    return false;
  }
  if (expiresAt <= now) {
    return false;
  }
  const elapsedMs = now.getTime() - startDate.getTime();
  return elapsedMs <= TRIAL_WINDOW_DAYS * 86_400_000;
}
