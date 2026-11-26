import {
  AssignmentStatus,
  PipelineStage,
  RecommendationType,
  WorkspaceRole,
} from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { WorkspaceAnalyticsService } from './workspace-analytics.service.js';

describe('WorkspaceAnalyticsService', () => {
  const scoutingReportCount = vi.fn();
  const scoutingAssignmentGroupBy = vi.fn();
  const scoutingReportGroupBy = vi.fn();
  const workspaceMemberFindMany = vi.fn();
  const pipelineEntryGroupBy = vi.fn();
  const scoutingReportAggregate = vi.fn();
  const scoutingReportFindMany = vi.fn();
  const scoutingAssignmentFindMany = vi.fn();

  const prismaMock = {
    scoutingReport: {
      count: scoutingReportCount,
      groupBy: scoutingReportGroupBy,
      aggregate: scoutingReportAggregate,
      findMany: scoutingReportFindMany,
    },
    scoutingAssignment: {
      groupBy: scoutingAssignmentGroupBy,
      findMany: scoutingAssignmentFindMany,
    },
    workspaceMember: {
      findMany: workspaceMemberFindMany,
    },
    pipelineEntry: {
      groupBy: pipelineEntryGroupBy,
    },
  } as unknown as PrismaService;

  let service: WorkspaceAnalyticsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new WorkspaceAnalyticsService(prismaMock);
  });

  it('scopes all analytics queries to workspaceId and aggregates department metrics cleanly', async () => {
    const now = new Date();
    scoutingReportCount.mockResolvedValue(4);
    scoutingAssignmentGroupBy.mockResolvedValue([
      {
        assignedToUserId: 'user-scout-1',
        status: AssignmentStatus.COMPLETED,
        _count: { _all: 2 },
      },
      {
        assignedToUserId: 'user-scout-1',
        status: AssignmentStatus.IN_PROGRESS,
        _count: { _all: 1 },
      },
    ]);
    scoutingReportGroupBy
      .mockResolvedValueOnce([
        { authorId: 'user-scout-1', _count: { _all: 3 } },
        { authorId: 'user-head-1', _count: { _all: 1 } },
      ])
      .mockResolvedValueOnce([
        { recommendation: RecommendationType.RECOMMEND, _count: { _all: 2 } },
        { recommendation: RecommendationType.SHORTLIST, _count: { _all: 2 } },
      ]);

    workspaceMemberFindMany.mockResolvedValue([
      {
        role: WorkspaceRole.HEAD_SCOUT,
        user: { id: 'user-head-1', fullName: 'Amine Mansouri' },
      },
      {
        role: WorkspaceRole.SCOUT,
        user: { id: 'user-scout-1', fullName: 'Karim Ziani' },
      },
    ]);

    pipelineEntryGroupBy.mockResolvedValue([
      { stage: PipelineStage.SCOUTING, _count: { _all: 3 } },
      { stage: PipelineStage.SIGNED, _count: { _all: 1 } },
      { stage: PipelineStage.REJECTED, _count: { _all: 2 } },
    ]);

    scoutingReportAggregate.mockResolvedValue({
      _avg: {
        technicalRating: 7.75,
        tacticalRating: 8.25,
        physicalRating: 7.5,
        mentalRating: 8.0,
      },
    });

    scoutingReportFindMany.mockResolvedValue([
      { createdAt: now },
      { createdAt: now },
    ]);
    scoutingAssignmentFindMany.mockResolvedValue([{ updatedAt: now }]);

    const analytics = await service.getDepartmentAnalytics('ws-club-a');

    expect(scoutingReportCount).toHaveBeenCalledWith({
      where: { workspaceId: 'ws-club-a' },
    });
    expect(scoutingAssignmentGroupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { workspaceId: 'ws-club-a' },
      }),
    );
    expect(pipelineEntryGroupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { workspaceId: 'ws-club-a' },
      }),
    );

    expect(analytics.summary).toEqual({
      totalReports: 4,
      completedAssignments: 2,
      activeAssignments: 1,
      completionRate: 66.7,
      activePipelinePlayers: 3,
      signedPlayers: 1,
    });

    expect(analytics.scoutPerformance[0]).toEqual({
      userId: 'user-scout-1',
      fullName: 'Karim Ziani',
      role: WorkspaceRole.SCOUT,
      reportsWritten: 3,
      assignmentsTotal: 3,
      assignmentsCompleted: 2,
      completionRate: 66.7,
    });
    expect(analytics.scoutPerformance[1].reportsWritten).toBe(1);

    expect(analytics.pipelineFunnel.SCOUTING).toBe(3);
    expect(analytics.pipelineFunnel.SIGNED).toBe(1);
    expect(analytics.pipelineFunnel.IDENTIFIED).toBe(0);

    expect(analytics.recommendations).toEqual({
      counts: {
        WATCH: 0,
        SHORTLIST: 2,
        RECOMMEND: 2,
        REJECT: 0,
      },
      avgTechnical: 7.75,
      avgTactical: 8.25,
      avgPhysical: 7.5,
      avgMental: 8,
    });

    expect(analytics.monthlyVelocity).toHaveLength(6);
    expect(analytics.monthlyVelocity[5]).toEqual(
      expect.objectContaining({
        reportsCount: 2,
        completedAssignmentsCount: 1,
      }),
    );
  });
});
