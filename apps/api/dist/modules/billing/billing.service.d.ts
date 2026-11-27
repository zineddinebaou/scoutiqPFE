import { PrismaService } from '../../prisma/prisma.service.js';
import { ActivityService } from '../workspaces/activity.service.js';
import type { SubscribePlanDto } from './dto/subscribe-plan.dto.js';
export declare class BillingService {
    private readonly prisma;
    private readonly activityService?;
    constructor(prisma: PrismaService, activityService?: ActivityService | undefined);
    listPlans(): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        isActive: boolean;
        code: import("@prisma/client").$Enums.PlanTier;
        targetSegment: string;
        annualPriceEur: number | null;
        currency: string;
        billingPeriod: string;
        features: import("@prisma/client/runtime/client").JsonValue;
        limits: import("@prisma/client/runtime/client").JsonValue;
        sortOrder: number;
    }[]>;
    getWorkspaceBilling(workspaceId: string): Promise<{
        subscription: {
            id: string;
            workspaceId: string;
            status: import("@prisma/client").$Enums.SubscriptionStatus;
            startDate: Date;
            renewalDate: Date;
            expiresAt: Date;
            paymentStatus: string;
            externalRef: string | null;
        };
        plan: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            code: import("@prisma/client").$Enums.PlanTier;
            targetSegment: string;
            annualPriceEur: number | null;
            currency: string;
            billingPeriod: string;
            features: import("@prisma/client/runtime/client").JsonValue;
            limits: import("@prisma/client/runtime/client").JsonValue;
            sortOrder: number;
        };
        usage: {
            aiRequests: {
                used: number;
                limit: number | null;
                resetsAt: string;
            };
            scoutingReports: {
                used: number;
                limit: number | null;
                resetsAt: string;
            };
            dataExports: {
                used: number;
                limit: number | null;
                resetsAt: string;
            };
            shortlists: {
                used: number;
                limit: number | null;
            };
            shortlistPlayers: {
                used: number;
                limit: number | null;
            };
            members: {
                used: number;
                limit: number | null;
            };
            privatePlayers: {
                used: number;
                limit: number | null;
            };
        };
        limits: {
            maxMembers: number | null;
            maxPrivatePlayers: number | null;
            maxShortlists: number | null;
            maxShortlistPlayers: number | null;
            maxReportsPerYear: number | null;
            maxAiRequestsPerMonth: number | null;
            maxExportsPerYear: number | null;
            maxComparePlayers: number | null;
            canExportPdf: boolean;
        };
    }>;
    subscribeWorkspace(workspaceId: string, dto: SubscribePlanDto, actorUserId?: string): Promise<{
        subscription: {
            id: string;
            workspaceId: string;
            status: import("@prisma/client").$Enums.SubscriptionStatus;
            startDate: Date;
            renewalDate: Date;
            expiresAt: Date;
            paymentStatus: string;
            externalRef: string | null;
        };
        plan: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isActive: boolean;
            code: import("@prisma/client").$Enums.PlanTier;
            targetSegment: string;
            annualPriceEur: number | null;
            currency: string;
            billingPeriod: string;
            features: import("@prisma/client/runtime/client").JsonValue;
            limits: import("@prisma/client/runtime/client").JsonValue;
            sortOrder: number;
        };
        usage: {
            aiRequests: {
                used: number;
                limit: number | null;
                resetsAt: string;
            };
            scoutingReports: {
                used: number;
                limit: number | null;
                resetsAt: string;
            };
            dataExports: {
                used: number;
                limit: number | null;
                resetsAt: string;
            };
            shortlists: {
                used: number;
                limit: number | null;
            };
            shortlistPlayers: {
                used: number;
                limit: number | null;
            };
            members: {
                used: number;
                limit: number | null;
            };
            privatePlayers: {
                used: number;
                limit: number | null;
            };
        };
        limits: {
            maxMembers: number | null;
            maxPrivatePlayers: number | null;
            maxShortlists: number | null;
            maxShortlistPlayers: number | null;
            maxReportsPerYear: number | null;
            maxAiRequestsPerMonth: number | null;
            maxExportsPerYear: number | null;
            maxComparePlayers: number | null;
            canExportPdf: boolean;
        };
    }>;
}
