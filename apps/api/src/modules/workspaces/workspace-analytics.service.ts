import { Injectable } from '@nestjs/common';
import {
  AssignmentStatus,
  PipelineStage,
  RecommendationType,
  type WorkspaceRole,
} from '@prisma/client';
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

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function roundNullableScore(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return null;
  }
  return Math.round(value * 100) / 100;
}

function formatUtcYearMonth(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function buildLastSixMonthKeys(referenceDate: Date): string[] {
  const months: string[] = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(
      Date.UTC(
        referenceDate.getUTCFullYear(),
        referenceDate.getUTCMonth() - offset,
        1,
      ),
    );
    months.push(formatUtcYearMonth(d));
  }
  return months;
}

@Injectable()
export class WorkspaceAnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Computes club-private recruitment department analytics strictly scoped to `workspaceId`.
   */
  async getDepartmentAnalytics(
    workspaceId: string,
  ): Promise<WorkspaceDepartmentAnalyticsResponse> {
    const now = new Date();
    const sixMonthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1, 0, 0, 0, 0),
    );

    const [
      totalReports,
      assignmentGroupsByMemberStatus,
      reportGroupsByAuthor,
      activeMembers,
      pipelineGroups,
      recommendationGroups,
      ratingAverages,
      recentReports,
      recentCompletedAssignments,
    ] = await Promise.all([
      this.prisma.scoutingReport.count({
        where: { workspaceId },
      }),
      this.prisma.scoutingAssignment.groupBy({
        by: ['assignedToUserId', 'status'],
        where: { workspaceId },
        _count: { _all: true },
      }),
      this.prisma.scoutingReport.groupBy({
        by: ['authorId'],
        where: { workspaceId },
        _count: { _all: true },
      }),
      this.prisma.workspaceMember.findMany({
        where: {
          workspaceId,
          user: { isActive: true },
        },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
        orderBy: [{ createdAt: 'asc' }],
      }),
      this.prisma.pipelineEntry.groupBy({
        by: ['stage'],
        where: { workspaceId },
        _count: { _all: true },
      }),
      this.prisma.scoutingReport.groupBy({
        by: ['recommendation'],
        where: { workspaceId },
        _count: { _all: true },
      }),
      this.prisma.scoutingReport.aggregate({
        where: { workspaceId },
        _avg: {
          technicalRating: true,
          tacticalRating: true,
          physicalRating: true,
          mentalRating: true,
        },
      }),
      this.prisma.scoutingReport.findMany({
        where: {
          workspaceId,
          createdAt: { gte: sixMonthStart },
        },
        select: { createdAt: true },
      }),
      this.prisma.scoutingAssignment.findMany({
        where: {
          workspaceId,
          status: AssignmentStatus.COMPLETED,
          updatedAt: { gte: sixMonthStart },
        },
        select: { updatedAt: true },
      }),
    ]);

    // Assignment totals & per-scout breakdown
    let completedAssignments = 0;
    let activeAssignments = 0;
    let totalAssignments = 0;

    const memberAssignmentsMap = new Map<
      string,
      { total: number; completed: number }
    >();

    for (const row of assignmentGroupsByMemberStatus) {
      const count = row._count._all;
      totalAssignments += count;

      if (row.status === AssignmentStatus.COMPLETED) {
        completedAssignments += count;
      } else if (
        row.status === AssignmentStatus.PENDING ||
        row.status === AssignmentStatus.IN_PROGRESS
      ) {
        activeAssignments += count;
      }

      const existing = memberAssignmentsMap.get(row.assignedToUserId) ?? {
        total: 0,
        completed: 0,
      };
      existing.total += count;
      if (row.status === AssignmentStatus.COMPLETED) {
        existing.completed += count;
      }
      memberAssignmentsMap.set(row.assignedToUserId, existing);
    }

    const reportCountByAuthor = new Map<string, number>(
      reportGroupsByAuthor.map((row) => [row.authorId, row._count._all]),
    );

    const scoutPerformance: ScoutPerformanceRow[] = activeMembers
      .map((member) => {
        const reportsWritten = reportCountByAuthor.get(member.user.id) ?? 0;
        const assignmentStats = memberAssignmentsMap.get(member.user.id) ?? {
          total: 0,
          completed: 0,
        };
        const memberCompletionRate =
          assignmentStats.total > 0
            ? roundToOneDecimal(
                (assignmentStats.completed / assignmentStats.total) * 100,
              )
            : 0;

        return {
          userId: member.user.id,
          fullName: member.user.fullName,
          role: member.role,
          reportsWritten,
          assignmentsTotal: assignmentStats.total,
          assignmentsCompleted: assignmentStats.completed,
          completionRate: memberCompletionRate,
        };
      })
      .sort((a, b) => {
        if (b.reportsWritten !== a.reportsWritten) {
          return b.reportsWritten - a.reportsWritten;
        }
        if (b.assignmentsCompleted !== a.assignmentsCompleted) {
          return b.assignmentsCompleted - a.assignmentsCompleted;
        }
        return a.fullName.localeCompare(b.fullName);
      });

    // Pipeline funnel
    const pipelineFunnel = Object.values(PipelineStage).reduce(
      (acc, stage) => {
        acc[stage] = 0;
        return acc;
      },
      {} as Record<PipelineStage, number>,
    );

    for (const row of pipelineGroups) {
      pipelineFunnel[row.stage] = row._count._all;
    }

    const signedPlayers = pipelineFunnel[PipelineStage.SIGNED];
    const activePipelinePlayers =
      pipelineFunnel[PipelineStage.IDENTIFIED] +
      pipelineFunnel[PipelineStage.INITIAL_REVIEW] +
      pipelineFunnel[PipelineStage.SCOUTING] +
      pipelineFunnel[PipelineStage.SHORTLISTED] +
      pipelineFunnel[PipelineStage.CONTACT] +
      pipelineFunnel[PipelineStage.NEGOTIATION];

    // Recommendations breakdown & average scores
    const recommendationCounts = Object.values(RecommendationType).reduce(
      (acc, type) => {
        acc[type] = 0;
        return acc;
      },
      {} as Record<RecommendationType, number>,
    );

    for (const row of recommendationGroups) {
      recommendationCounts[row.recommendation] = row._count._all;
    }

    // Last 6 months velocity (UTC YYYY-MM)
    const monthKeys = buildLastSixMonthKeys(now);
    const reportsByMonth = new Map<string, number>();
    const assignmentsByMonth = new Map<string, number>();

    for (const key of monthKeys) {
      reportsByMonth.set(key, 0);
      assignmentsByMonth.set(key, 0);
    }

    for (const report of recentReports) {
      const key = formatUtcYearMonth(report.createdAt);
      if (reportsByMonth.has(key)) {
        reportsByMonth.set(key, (reportsByMonth.get(key) ?? 0) + 1);
      }
    }

    for (const assignment of recentCompletedAssignments) {
      const key = formatUtcYearMonth(assignment.updatedAt);
      if (assignmentsByMonth.has(key)) {
        assignmentsByMonth.set(key, (assignmentsByMonth.get(key) ?? 0) + 1);
      }
    }

    const monthlyVelocity: MonthlyVelocityPoint[] = monthKeys.map((month) => ({
      month,
      reportsCount: reportsByMonth.get(month) ?? 0,
      completedAssignmentsCount: assignmentsByMonth.get(month) ?? 0,
    }));

    return {
      workspaceId,
      summary: {
        totalReports,
        completedAssignments,
        activeAssignments,
        completionRate:
          totalAssignments > 0
            ? roundToOneDecimal((completedAssignments / totalAssignments) * 100)
            : 0,
        activePipelinePlayers,
        signedPlayers,
      },
      scoutPerformance,
      pipelineFunnel,
      recommendations: {
        counts: recommendationCounts,
        avgTechnical: roundNullableScore(ratingAverages._avg.technicalRating),
        avgTactical: roundNullableScore(ratingAverages._avg.tacticalRating),
        avgPhysical: roundNullableScore(ratingAverages._avg.physicalRating),
        avgMental: roundNullableScore(ratingAverages._avg.mentalRating),
      },
      monthlyVelocity,
    };
  }
}
