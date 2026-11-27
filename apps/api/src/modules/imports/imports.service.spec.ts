import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { WorkspaceRole } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import {
  computeDataConfidence,
  computePer90Metrics,
  ImportsService,
  percentileRank,
} from './imports.service.js';

describe('ImportsService & RolesGuard', () => {
  it('computes per-90 rates and dataConfidence accurately from raw sample minutes', () => {
    const per90 = computePer90Metrics({
      minutesPlayed: 900,
      goals: 5,
      assists: 2,
      xg: 4.5,
      xa: 1.8,
      progressivePasses: 50,
      progressiveCarries: 30,
      pressures: 180,
      interceptions: 15,
      tacklesWon: 20,
      aerialsWon: 12,
      aerialsTotal: 20,
    });

    expect(per90.goalsPer90).toBe(0.5);
    expect(per90.xgPer90).toBe(0.45);
    expect(per90.progressivePassesPer90).toBe(5);
    expect(per90.aerialWinPct).toBe(60);

    expect(computeDataConfidence(0)).toBe(0.25);
    expect(computeDataConfidence(450)).toBeGreaterThan(0.45);
    expect(computeDataConfidence(1800)).toBe(0.98);
    expect(percentileRank(10, [5, 10, 20])).toBe(50);
  });

  it('returns downloadable CSV template headers and sample row', () => {
    const prisma = {} as PrismaService;
    const service = new ImportsService(prisma);
    const tpl = service.getCsvTemplate();

    expect(tpl.filename).toBe('scoutiq-players-template.csv');
    expect(tpl.headers).toContain('fullName');
    expect(tpl.headers).toContain('minutesPlayed');
    expect(tpl.csv.split('\n')[0]).toBe(tpl.headers.join(','));
  });

  it('upserts entities inside a transaction, emits low-sample warnings, and recalculates peer percentiles', async () => {
    const statUpdateMock = vi.fn().mockResolvedValue({});
    const txMock = {
      competition: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'comp_1' }),
      },
      season: {
        upsert: vi.fn().mockResolvedValue({ id: 'season_1' }),
      },
      club: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'club_1' }),
      },
      player: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'player_1' }),
        update: vi.fn(),
      },
      playerSeasonStat: {
        upsert: vi.fn().mockResolvedValue({}),
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'stat_1',
            sampleSizeSufficient: false,
            per90Metrics: {
              goalsPer90: 0.25,
              assistsPer90: 0,
              xgPer90: 0.2,
              xaPer90: 0.1,
              progressivePassesPer90: 5,
              progressiveCarriesPer90: 2,
              pressuresPer90: 18,
              interceptionsPer90: 2.5,
              tacklesWonPer90: 3,
              aerialWinPct: 50,
            },
          },
          {
            id: 'stat_existing',
            sampleSizeSufficient: true,
            per90Metrics: {
              goalsPer90: 0.1,
              assistsPer90: 0.15,
              xgPer90: 0.12,
              xaPer90: 0.18,
              progressivePassesPer90: 7,
              progressiveCarriesPer90: 3,
              pressuresPer90: 20,
              interceptionsPer90: 1.8,
              tacklesWonPer90: 2.2,
              aerialWinPct: 65,
            },
          },
        ]),
        update: statUpdateMock,
      },
    };

    const prisma = {
      $transaction: vi.fn().mockImplementation(async (fn) => fn(txMock)),
    } as unknown as PrismaService;

    const service = new ImportsService(prisma);
    const summary = await service.importPlayers('ws_club_a', {
      dataSource: 'FBref Open Data',
      sourceUrl: 'https://fbref.com/example',
      isSynthetic: false,
      records: [
        {
          fullName: 'Nabil Test Prospect',
          age: 20,
          nationality: 'Algeria',
          primaryPosition: 'CDM',
          clubName: 'JS Kabylie',
          competitionName: 'Algerian Ligue Professionnelle 1',
          seasonLabel: '2025/2026',
          appearances: 6,
          starts: 4,
          minutesPlayed: 360,
          goals: 1,
          assists: 0,
          xg: 0.8,
          xa: 0.4,
          progressivePasses: 20,
          progressiveCarries: 8,
          tacklesWon: 12,
          interceptions: 10,
          aerialsWon: 4,
          aerialsTotal: 8,
          pressures: 72,
        },
      ],
    });

    expect(txMock.player.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          workspaceId: 'ws_club_a',
        }),
      }),
    );
    expect(txMock.player.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          workspaceId: 'ws_club_a',
        }),
      }),
    );
    expect(summary).toMatchObject({
      createdPlayers: 1,
      updatedPlayers: 0,
      statsUpserted: 1,
    });
    expect(summary.warnings).toHaveLength(1);
    expect(summary.warnings[0]).toContain('low sample minutes');
    expect(statUpdateMock).toHaveBeenCalledTimes(2);
    expect(statUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'stat_1' },
        data: expect.objectContaining({
          percentiles: expect.objectContaining({ peerGroup: 'DM_CM' }),
          scoutIqRating: expect.any(Number),
        }),
      }),
    );
  });

  it('enforces allowed roles in RolesGuard', () => {
    const reflector = {
      getAllAndOverride: vi
        .fn()
        .mockReturnValue([
          WorkspaceRole.CLUB_ADMIN,
          WorkspaceRole.SPORTING_DIRECTOR,
          WorkspaceRole.ANALYST,
        ]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    const makeCtx = (role: WorkspaceRole) =>
      ({
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ workspaceMember: { role } }),
        }),
      }) as unknown as ExecutionContext;

    expect(guard.canActivate(makeCtx(WorkspaceRole.ANALYST))).toBe(true);
    expect(guard.canActivate(makeCtx(WorkspaceRole.CLUB_ADMIN))).toBe(true);
    expect(() => guard.canActivate(makeCtx(WorkspaceRole.SCOUT))).toThrow(
      ForbiddenException,
    );
    expect(() => guard.canActivate(makeCtx(WorkspaceRole.VIEWER))).toThrow(
      ForbiddenException,
    );
  });
});
