import { PrismaService } from '../../prisma/prisma.service.js';
import { ActivityService } from '../workspaces/activity.service.js';
export interface PlanLimitsJson {
    maxMembers?: number | null;
    maxUsers?: number | null;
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
}
export declare function getMonthlyPeriodKey(now?: Date): {
    periodKey: string;
    resetsAt: string;
};
export declare function getAnnualPeriodKey(now?: Date): {
    periodKey: string;
    resetsAt: string;
};
export declare function resolvePlanLimits(raw: unknown): {
    maxMembers: number | null;
    maxShortlists: number | null;
    maxShortlistPlayers: number | null;
    maxReportsPerYear: number | null;
    maxAiRequestsPerMonth: number | null;
    maxExportsPerYear: number | null;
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
    assertAndRecordExportUsage(workspaceId: string, context?: {
        actorUserId?: string;
        entityTitle?: string;
        entityLink?: string;
        format?: 'PDF' | 'CSV';
    }): Promise<void>;
}
