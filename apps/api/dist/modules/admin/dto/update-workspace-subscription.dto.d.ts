import { PlanTier, SubscriptionStatus } from '@prisma/client';
export declare class UpdateWorkspaceSubscriptionDto {
    planCode?: PlanTier;
    status?: SubscriptionStatus;
    expiresAt?: string;
    paymentStatus?: string;
}
