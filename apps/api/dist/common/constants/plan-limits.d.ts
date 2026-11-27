import { SubscriptionStatus } from '@prisma/client';
export type CanonicalPlanTier = 'STARTER' | 'PRO' | 'ENTERPRISE';
export interface PlanQuotaLimits {
    maxMembers: number | null;
    maxPrivatePlayers: number | null;
    maxShortlists: number | null;
    maxComparePlayers: number | null;
    monthlyAiQueries: number | null;
    canExportPdf: boolean;
}
export declare const TRIAL_WINDOW_DAYS = 14;
export declare const PLAN_LIMITS: Record<CanonicalPlanTier, PlanQuotaLimits>;
export declare function toCanonicalPlanTier(planCode?: string | null): CanonicalPlanTier;
export declare function isWithinTrialWindow(status: SubscriptionStatus, startDate: Date, expiresAt: Date, now?: Date): boolean;
