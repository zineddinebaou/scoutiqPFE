import { PrismaService } from '../../prisma/prisma.service.js';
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
};
export declare class SubscriptionEnforcementService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private getActiveSubscriptionOrThrow;
    private throwLimitReached;
    assertAndRecordAiUsage(workspaceId: string): Promise<void>;
    assertAndRecordReportUsage(workspaceId: string): Promise<void>;
    assertShortlistCapacity(workspaceId: string): Promise<void>;
    assertShortlistPlayerCapacity(workspaceId: string): Promise<void>;
    assertMemberCapacity(workspaceId: string): Promise<void>;
}
