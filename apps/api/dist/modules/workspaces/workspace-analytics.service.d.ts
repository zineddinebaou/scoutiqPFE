import { PipelineStage, RecommendationType, type WorkspaceRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
export interface WorkspaceAnalyticsSummary {
    totalReports: number;
    completedAssignments: number;
    activeAssignments: number;
    completionRate: number;
    activePipelinePlayers: number;
    signedPlayers: number;
}
export interface ScoutPerformanceRow {
    userId: string;
    fullName: string;
    role: WorkspaceRole;
    reportsWritten: number;
    assignmentsTotal: number;
    assignmentsCompleted: number;
    completionRate: number;
}
export interface WorkspaceRecommendationAnalytics {
    counts: Record<RecommendationType, number>;
    avgTechnical: number | null;
    avgTactical: number | null;
    avgPhysical: number | null;
    avgMental: number | null;
}
export interface MonthlyVelocityPoint {
    month: string;
    reportsCount: number;
    completedAssignmentsCount: number;
}
export interface WorkspaceDepartmentAnalyticsResponse {
    workspaceId: string;
    summary: WorkspaceAnalyticsSummary;
    scoutPerformance: ScoutPerformanceRow[];
    pipelineFunnel: Record<PipelineStage, number>;
    recommendations: WorkspaceRecommendationAnalytics;
    monthlyVelocity: MonthlyVelocityPoint[];
}
export declare class WorkspaceAnalyticsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getDepartmentAnalytics(workspaceId: string): Promise<WorkspaceDepartmentAnalyticsResponse>;
}
