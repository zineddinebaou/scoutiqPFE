import { PlanTier, SubscriptionStatus } from '@prisma/client';
export const TRIAL_WINDOW_DAYS = 14;
export const PLAN_LIMITS = {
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
export function toCanonicalPlanTier(planCode) {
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
export function isWithinTrialWindow(status, startDate, expiresAt, now = new Date()) {
    if (status !== SubscriptionStatus.PENDING) {
        return false;
    }
    if (expiresAt <= now) {
        return false;
    }
    const elapsedMs = now.getTime() - startDate.getTime();
    return elapsedMs <= TRIAL_WINDOW_DAYS * 86_400_000;
}
//# sourceMappingURL=plan-limits.js.map