var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { AssignmentStatus, PipelineStage, RecommendationType, } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
function roundToOneDecimal(value) {
    return Math.round(value * 10) / 10;
}
function roundNullableScore(value) {
    if (typeof value !== 'number' || Number.isNaN(value)) {
        return null;
    }
    return Math.round(value * 100) / 100;
}
function formatUtcYearMonth(date) {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
}
function buildLastSixMonthKeys(referenceDate) {
    const months = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
        const d = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth() - offset, 1));
        months.push(formatUtcYearMonth(d));
    }
    return months;
}
let WorkspaceAnalyticsService = class WorkspaceAnalyticsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getDepartmentAnalytics(workspaceId) {
        const now = new Date();
        const sixMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1, 0, 0, 0, 0));
        const [totalReports, assignmentGroupsByMemberStatus, reportGroupsByAuthor, activeMembers, pipelineGroups, recommendationGroups, ratingAverages, recentReports, recentCompletedAssignments,] = await Promise.all([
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
        let completedAssignments = 0;
        let activeAssignments = 0;
        let totalAssignments = 0;
        const memberAssignmentsMap = new Map();
        for (const row of assignmentGroupsByMemberStatus) {
            const count = row._count._all;
            totalAssignments += count;
            if (row.status === AssignmentStatus.COMPLETED) {
                completedAssignments += count;
            }
            else if (row.status === AssignmentStatus.PENDING ||
                row.status === AssignmentStatus.IN_PROGRESS) {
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
        const reportCountByAuthor = new Map(reportGroupsByAuthor.map((row) => [row.authorId, row._count._all]));
        const scoutPerformance = activeMembers
            .map((member) => {
            const reportsWritten = reportCountByAuthor.get(member.user.id) ?? 0;
            const assignmentStats = memberAssignmentsMap.get(member.user.id) ?? {
                total: 0,
                completed: 0,
            };
            const memberCompletionRate = assignmentStats.total > 0
                ? roundToOneDecimal((assignmentStats.completed / assignmentStats.total) * 100)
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
        const pipelineFunnel = Object.values(PipelineStage).reduce((acc, stage) => {
            acc[stage] = 0;
            return acc;
        }, {});
        for (const row of pipelineGroups) {
            pipelineFunnel[row.stage] = row._count._all;
        }
        const signedPlayers = pipelineFunnel[PipelineStage.SIGNED];
        const activePipelinePlayers = pipelineFunnel[PipelineStage.IDENTIFIED] +
            pipelineFunnel[PipelineStage.INITIAL_REVIEW] +
            pipelineFunnel[PipelineStage.SCOUTING] +
            pipelineFunnel[PipelineStage.SHORTLISTED] +
            pipelineFunnel[PipelineStage.CONTACT] +
            pipelineFunnel[PipelineStage.NEGOTIATION];
        const recommendationCounts = Object.values(RecommendationType).reduce((acc, type) => {
            acc[type] = 0;
            return acc;
        }, {});
        for (const row of recommendationGroups) {
            recommendationCounts[row.recommendation] = row._count._all;
        }
        const monthKeys = buildLastSixMonthKeys(now);
        const reportsByMonth = new Map();
        const assignmentsByMonth = new Map();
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
        const monthlyVelocity = monthKeys.map((month) => ({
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
                completionRate: totalAssignments > 0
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
};
WorkspaceAnalyticsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], WorkspaceAnalyticsService);
export { WorkspaceAnalyticsService };
//# sourceMappingURL=workspace-analytics.service.js.map