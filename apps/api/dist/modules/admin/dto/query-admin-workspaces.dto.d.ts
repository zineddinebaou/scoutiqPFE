import { PlanTier, SubscriptionStatus } from '@prisma/client';
export declare class QueryAdminWorkspacesDto {
    search?: string;
    status?: SubscriptionStatus;
    planCode?: PlanTier;
}
