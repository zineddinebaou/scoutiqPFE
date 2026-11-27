import { SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ActivityService } from '../workspaces/activity.service.js';
export interface PlanLimitsJson {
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
    monthlyAiQueries?: number | null;
    maxExportsPerYear?: number | null;
    maxAnnualDataExports?: number | null;
    maxComparePlayers?: number | null;
    canExportPdf?: boolean;
}
export declare function getMonthlyPeriodKey(now?: Date): {
    periodKey: string;
    resetsAt: string;
};
export declare function getAnnualPeriodKey(now?: Date): {
    periodKey: string;
    resetsAt: string;
};
export declare function resolvePlanLimits(raw: unknown, planCode?: string | null, status?: SubscriptionStatus): {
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
export declare class SubscriptionEnforcementService {
    private readonly prisma;
    private readonly activityService?;
    constructor(prisma: PrismaService, activityService?: ActivityService | undefined);
    private getActiveSubscriptionOrThrow;
    private throwLimitReached;
    assertAndRecordAiUsage(workspaceId: string): Promise<void>;
    assertAndRecordReportUsage(workspaceId: string): Promise<void>;
    assertShortlistCapacity(workspaceId: string): Promise<void>;
    assertShortlistPlayerCapacity(workspaceId: string): Promise<void>;
    assertMemberCapacity(workspaceId: string): Promise<void>;
    assertPrivatePlayerCapacity(workspaceId: string, incomingNewCount?: number): Promise<void>;
    assertCompareCapacity(workspaceId: string, requestedCount: number): Promise<void>;
    assertAndRecordExportUsage(workspaceId: string, context?: {
        actorUserId?: string;
        entityTitle?: string;
        entityLink?: string;
        format?: 'PDF' | 'CSV';
    }): Promise<void>;
}
