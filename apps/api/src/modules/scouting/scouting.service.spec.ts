import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  AssignmentStatus,
  PipelineStage,
  PriorityLevel,
  RecommendationType,
  WorkspaceRole,
} from '@prisma/client';
import { vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { ScoutingService } from './scouting.service.js';

describe('ScoutingService (Tenant Isolation & Workflows)', () => {
  const shortlistFindMany = vi.fn();
  const shortlistFindFirst = vi.fn();
  const shortlistCreate = vi.fn();
  const shortlistCount = vi.fn();
  const shortlistPlayerFindFirst = vi.fn();
  const shortlistPlayerCreate = vi.fn();
  const shortlistPlayerDeleteMany = vi.fn();
  const shortlistPlayerCount = vi.fn();
  const shortlistPlayerFindMany = vi.fn();
  const playerFindFirst = vi.fn();
  const playerFindMany = vi.fn();
  const playerCount = vi.fn();
  const reportCreate = vi.fn();
  const reportFindMany = vi.fn();
  const reportCount = vi.fn();
  const assignmentFindFirst = vi.fn();
  const assignmentCount = vi.fn();
  const scoutingAssignmentFindFirst = vi.fn();
  const scoutingAssignmentUpdateMany = vi.fn();
  const scoutingAssignmentCount = vi.fn();
  const workspaceMemberFindUnique = vi.fn();
  const pipelineFindFirst = vi.fn();
  const pipelineCreate = vi.fn();
  const pipelineFindMany = vi.fn();
  const pipelineUpdateMany = vi.fn();
  const pipelineGroupBy = vi.fn();
  const matchLogFindMany = vi.fn();
  const matchLogFindFirst = vi.fn();
  const matchLogCreate = vi.fn();
  const matchLogDeleteMany = vi.fn();
  const matchScorecardFindMany = vi.fn();
  const matchScorecardCreate = vi.fn();
  const tacticalLineupFindMany = vi.fn();
  const tacticalLineupFindFirst = vi.fn();
  const tacticalLineupCreate = vi.fn();
  const tacticalLineupUpdate = vi.fn();
  const workspaceActivityCreate = vi.fn();

  const prismaMock = {
    shortlist: {
      findMany: shortlistFindMany,
      findFirst: shortlistFindFirst,
      create: shortlistCreate,
      count: shortlistCount,
    },
    shortlistPlayer: {
      findFirst: shortlistPlayerFindFirst,
      create: shortlistPlayerCreate,
      deleteMany: shortlistPlayerDeleteMany,
      count: shortlistPlayerCount,
      findMany: shortlistPlayerFindMany,
    },
    player: {
      findFirst: playerFindFirst,
      findMany: playerFindMany,
      count: playerCount,
    },
    scoutingReport: {
      create: reportCreate,
      findMany: reportFindMany,
      count: reportCount,
    },
    scoutAssignment: {
      findFirst: assignmentFindFirst,
      count: assignmentCount,
    },
    scoutingAssignment: {
      findFirst: scoutingAssignmentFindFirst,
      updateMany: scoutingAssignmentUpdateMany,
      count: scoutingAssignmentCount,
    },
    workspaceMember: {
      findUnique: workspaceMemberFindUnique,
    },
    pipelineEntry: {
      findFirst: pipelineFindFirst,
      create: pipelineCreate,
      findMany: pipelineFindMany,
      updateMany: pipelineUpdateMany,
      groupBy: pipelineGroupBy,
    },
    matchScoutingLog: {
      findMany: matchLogFindMany,
      findFirst: matchLogFindFirst,
      create: matchLogCreate,
      deleteMany: matchLogDeleteMany,
    },
    matchScorecard: {
      findMany: matchScorecardFindMany,
      create: matchScorecardCreate,
    },
    tacticalLineup: {
      findMany: tacticalLineupFindMany,
      findFirst: tacticalLineupFindFirst,
      create: tacticalLineupCreate,
      update: tacticalLineupUpdate,
    },
    workspaceActivity: {
      create: workspaceActivityCreate,
    },
  } as unknown as PrismaService;

  const service = new ScoutingService(prismaMock);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('scopes listShortlists strictly to the verified workspaceId', async () => {
    shortlistFindMany.mockResolvedValue([
      {
        id: 'sl-1',
        workspaceId: 'ws-a',
        name: 'Summer #6 Targets',
        description: null,
        priority: PriorityLevel.HIGH,
        createdById: 'usr-1',
        createdAt: new Date(),
        updatedAt: new Date(),
        _count: { players: 2 },
        createdBy: { id: 'usr-1', fullName: 'Director', email: 'd@club.dz' },
        players: [],
      },
    ]);

    const result = await service.listShortlists('ws-a');

    expect(shortlistFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { workspaceId: 'ws-a' },
      }),
    );
    expect(result[0].playerCount).toBe(2);
  });

  it('prevents adding a player to a shortlist owned by another workspace', async () => {
    shortlistFindFirst.mockResolvedValue(null);
    playerFindFirst.mockResolvedValue({ id: 'seed-player-09' });

    await expect(
      service.addPlayerToShortlist('ws-b', 'sl-owned-by-ws-a', {
        playerId: 'seed-player-09',
        priority: PriorityLevel.HIGH,
      }),
    ).rejects.toThrow(NotFoundException);

    expect(shortlistFindFirst).toHaveBeenCalledWith({
      where: { id: 'sl-owned-by-ws-a', workspaceId: 'ws-b' },
      select: { id: true },
    });
    expect(shortlistPlayerCreate).not.toHaveBeenCalled();
  });

  it('prevents duplicate player additions to the same shortlist', async () => {
    shortlistFindFirst.mockResolvedValue({ id: 'sl-1' });
    playerFindFirst.mockResolvedValue({ id: 'seed-player-09' });
    shortlistPlayerFindFirst.mockResolvedValue({ id: 'existing-sp' });

    await expect(
      service.addPlayerToShortlist('ws-a', 'sl-1', {
        playerId: 'seed-player-09',
        priority: PriorityLevel.MEDIUM,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('creates a scouting report scoped by workspaceId and authorId and computes overallRating if omitted', async () => {
    playerFindFirst.mockResolvedValue({ id: 'seed-player-09' });
    reportCreate.mockResolvedValue({
      id: 'rep-1',
      workspaceId: 'ws-a',
      playerId: 'seed-player-09',
      authorId: 'usr-1',
      overallRating: 8.5,
      summary: 'Strong press resistance under high pressure.',
      recommendation: RecommendationType.RECOMMEND,
    });

    const created = await service.createReport('ws-a', 'usr-1', {
      playerId: 'seed-player-09',
      technicalRating: 9,
      tacticalRating: 8.5,
      physicalRating: 8,
      mentalRating: 8.5,
      overallAssessment: 'Strong press resistance under high pressure.',
      recommendation: RecommendationType.RECOMMEND,
    });

    expect(reportCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          workspaceId: 'ws-a',
          authorId: 'usr-1',
          overallRating: 8.5,
          summary: 'Strong press resistance under high pressure.',
        }),
      }),
    );
    expect(created.overallAssessment).toBe(
      'Strong press resistance under high pressure.',
    );
  });

  it('rejects pipeline stage updates when entry belongs to a different workspace', async () => {
    pipelineFindFirst.mockResolvedValue(null);

    await expect(
      service.updatePipelineStage('ws-b', 'pipe-from-ws-a', {
        stage: PipelineStage.SHORTLISTED,
      }),
    ).rejects.toThrow(NotFoundException);

    expect(pipelineFindFirst).toHaveBeenCalledWith({
      where: { id: 'pipe-from-ws-a', workspaceId: 'ws-b' },
      select: { id: true, stage: true },
    });
    expect(pipelineUpdateMany).not.toHaveBeenCalled();
  });

  it('computes workspace-scoped dashboard metrics and all 8 pipeline stages', async () => {
    playerCount.mockResolvedValue(24);
    shortlistPlayerCount.mockResolvedValue(3);
    shortlistCount.mockResolvedValue(1);
    reportCount.mockResolvedValueOnce(2).mockResolvedValueOnce(1);
    scoutingAssignmentCount.mockResolvedValue(0);
    pipelineGroupBy.mockResolvedValue([
      { stage: PipelineStage.IDENTIFIED, _count: { _all: 1 } },
      { stage: PipelineStage.SHORTLISTED, _count: { _all: 2 } },
    ]);
    shortlistPlayerFindMany.mockResolvedValue([]);
    reportFindMany.mockResolvedValue([]);

    const summary = await service.getDashboardSummary('ws-a');

    expect(summary.workspaceId).toBe('ws-a');
    expect(summary.metrics).toEqual({
      totalGlobalPlayersTracked: 24,
      shortlistedCount: 3,
      shortlistListsCount: 1,
      reportsCount: 2,
      pendingReviewReportsCount: 1,
      activeAssignmentsCount: 0,
      activePipelineCount: 3,
    });
    expect(summary.pipelineBreakdown).toHaveLength(8);
    expect(
      summary.pipelineBreakdown.find((s) => s.stage === PipelineStage.SHORTLISTED)
        ?.count,
    ).toBe(2);
  });

  it('prevents an unassigned scout from updating another scout assignment status', async () => {
    scoutingAssignmentFindFirst.mockResolvedValue({
      id: 'asg-1',
      assignedToUserId: 'usr-other-scout',
    });

    await expect(
      service.updateAssignmentStatus(
        {
          id: 'wm-scout',
          workspaceId: 'ws-a',
          userId: 'usr-scout-1',
          role: WorkspaceRole.SCOUT,
          workspace: { id: 'ws-a', name: 'Club A', slug: 'club-a' },
        },
        'asg-1',
        { status: AssignmentStatus.COMPLETED },
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(scoutingAssignmentUpdateMany).not.toHaveBeenCalled();
  });

  it('scopes deleteMatchLog by workspaceId and allows creator or scouting leadership while rejecting other scouts', async () => {
    matchLogFindFirst.mockResolvedValueOnce(null);
    await expect(
      service.deleteMatchLog(
        {
          id: 'wm-b',
          workspaceId: 'ws-b',
          userId: 'usr-b',
          role: WorkspaceRole.CLUB_ADMIN,
          workspace: { id: 'ws-b', name: 'Club B', slug: 'club-b' },
        },
        'log-from-ws-a',
      ),
    ).rejects.toThrow(NotFoundException);

    matchLogFindFirst.mockResolvedValueOnce({
      id: 'log-1',
      scoutUserId: 'usr-other',
    });
    await expect(
      service.deleteMatchLog(
        {
          id: 'wm-scout',
          workspaceId: 'ws-a',
          userId: 'usr-scout-1',
          role: WorkspaceRole.SCOUT,
          workspace: { id: 'ws-a', name: 'Club A', slug: 'club-a' },
        },
        'log-1',
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(matchLogDeleteMany).not.toHaveBeenCalled();

    matchLogFindFirst.mockResolvedValueOnce({
      id: 'log-1',
      scoutUserId: 'usr-other',
    });
    await expect(
      service.deleteMatchLog(
        {
          id: 'wm-head',
          workspaceId: 'ws-a',
          userId: 'usr-head',
          role: WorkspaceRole.HEAD_SCOUT,
          workspace: { id: 'ws-a', name: 'Club A', slug: 'club-a' },
        },
        'log-1',
      ),
    ).resolves.toEqual({ deleted: true, id: 'log-1' });
    expect(matchLogDeleteMany).toHaveBeenCalledWith({
      where: { id: 'log-1', workspaceId: 'ws-a' },
    });
  });

  it('exports shortlist CSV with UTF-8 BOM and RFC-4180 quoting strictly scoped by workspaceId', async () => {
    shortlistFindFirst.mockResolvedValueOnce(null);
    await expect(
      service.exportShortlistCsv('ws-b', 'sl-from-ws-a'),
    ).rejects.toThrow(NotFoundException);

    shortlistFindFirst.mockResolvedValueOnce({
      id: 'sl-1',
      name: 'Priority #6 Targets',
      players: [
        {
          priority: PriorityLevel.HIGH,
          notes: 'Top target, "box-to-box" profile · لاعب وسط',
          player: {
            fullName: 'Yacine Brahimi',
            dateOfBirth: new Date('1998-05-10T00:00:00Z'),
            nationality: 'Algeria',
            primaryPosition: 'CM',
            marketValueEur: 1200000,
            isSynthetic: true,
            currentClub: { name: 'CR Belouizdad' },
            seasonStats: [
              {
                minutesPlayed: 1620,
                goals: 4,
                assists: 6,
                expectedGoals: 3.4,
                expectedAssists: 4.8,
                scoutIqRating: 8.34,
              },
            ],
          },
        },
      ],
    });

    const result = await service.exportShortlistCsv('ws-a', 'sl-1', 'usr-1');
    expect(result.filename).toBe('scoutiq-shortlist-sl-1.csv');
    expect(result.csv.startsWith('\uFEFFFull Name,Age,Nationality,')).toBe(true);
    expect(result.csv).toContain(
      '"Top target, ""box-to-box"" profile · لاعب وسط"',
    );
    expect(result.csv).toContain('8.3,HIGH');
  });

  it('creates a live match scorecard scoped by workspaceId with auto-computed overallRating', async () => {
    playerFindFirst.mockResolvedValueOnce({ id: 'pl-1' });
    matchScorecardCreate.mockResolvedValueOnce({
      id: 'sc-1',
      workspaceId: 'ws-a',
      playerId: 'pl-1',
      authorId: 'usr-1',
      matchTitle: 'Arsenal vs Chelsea',
      opponent: 'Chelsea FC',
      matchDate: new Date('2026-11-27T00:00:00Z'),
      minutesObserved: 85,
      technicalRating: 8,
      tacticalRating: 7,
      physicalRating: 9,
      mentalRating: 8,
      overallRating: 8,
      strengths: 'Clean First Touch, Press Resistant',
      weaknesses: 'Late Tracking Back',
      verdict: 'SIGN',
      createdAt: new Date('2026-11-27T12:00:00Z'),
      player: {
        id: 'pl-1',
        fullName: 'Rayan Cherki',
        primaryPosition: 'AM',
        isSynthetic: true,
        currentClub: { name: 'Olympique Lyonnais' },
      },
      author: { id: 'usr-1', fullName: 'Lead Scout' },
    });
    workspaceActivityCreate.mockResolvedValueOnce({ id: 'act-1' });

    const created = await service.createMatchScorecard('ws-a', 'usr-1', {
      playerId: 'pl-1',
      matchTitle: 'Arsenal vs Chelsea',
      opponent: 'Chelsea FC',
      matchDate: '2026-11-27',
      minutesObserved: 85,
      technicalRating: 8,
      tacticalRating: 7,
      physicalRating: 9,
      mentalRating: 8,
      strengths: 'Clean First Touch, Press Resistant',
      weaknesses: 'Late Tracking Back',
      verdict: 'SIGN',
    });

    expect(matchScorecardCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          workspaceId: 'ws-a',
          authorId: 'usr-1',
          playerId: 'pl-1',
          overallRating: 8,
          verdict: 'SIGN',
        }),
      }),
    );
    expect(created.overallRating).toBe(8);
    expect(created.player.clubName).toBe('Olympique Lyonnais');
  });

  it('rejects saving a tactical lineup referencing players outside the workspace visibility scope', async () => {
    playerFindMany.mockResolvedValueOnce([{ id: 'pl-visible' }]);

    await expect(
      service.saveTacticalLineup('ws-a', 'usr-1', {
        name: 'Summer XI',
        formation: '4-3-3',
        slots: {
          ST: { primaryPlayerId: 'pl-visible', backupPlayerId: 'pl-foreign' },
        },
      }),
    ).rejects.toThrow(NotFoundException);

    expect(tacticalLineupCreate).not.toHaveBeenCalled();
  });
});
