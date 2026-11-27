import {
  BadRequestException,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { PreferredFoot } from '@prisma/client';
import { vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { ComparePlayersDto } from './dto/compare-players.dto.js';
import {
  QueryDiscoveryDto,
  QueryPlayersDto,
  QuerySimilarPlayersDto,
} from './dto/query-players.dto.js';
import { PlayersService } from './players.service.js';

describe('PlayersModule DTOs & PlayersService', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });

  describe('QueryPlayersDto', () => {
    it('coerces numeric query strings via @Type(() => Number)', async () => {
      const dto = (await pipe.transform(
        {
          minAge: '19',
          maxAge: '24',
          minMinutes: '900',
          page: '2',
          limit: '15',
          position: 'CDM',
        },
        { type: 'query', metatype: QueryPlayersDto },
      )) as QueryPlayersDto;

      expect(dto.minAge).toBe(19);
      expect(dto.maxAge).toBe(24);
      expect(dto.minMinutes).toBe(900);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(15);
      expect(dto.position).toBe('CDM');
    });

    it('rejects out-of-range numeric parameters', async () => {
      await expect(
        pipe.transform(
          { minAge: '10', limit: '500' },
          { type: 'query', metatype: QueryPlayersDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('accepts contractStatus on QueryPlayersDto & QueryDiscoveryDto and limit on QuerySimilarPlayersDto', async () => {
      const playersDto = (await pipe.transform(
        { contractStatus: 'EXPIRING_6M' },
        { type: 'query', metatype: QueryPlayersDto },
      )) as QueryPlayersDto;
      expect(playersDto.contractStatus).toBe('EXPIRING_6M');

      const discoveryDto = (await pipe.transform(
        { contractStatus: 'FREE_AGENT' },
        { type: 'query', metatype: QueryDiscoveryDto },
      )) as QueryDiscoveryDto;
      expect(discoveryDto.contractStatus).toBe('FREE_AGENT');

      const similarDto = (await pipe.transform(
        { limit: '5' },
        { type: 'query', metatype: QuerySimilarPlayersDto },
      )) as QuerySimilarPlayersDto;
      expect(similarDto.limit).toBe(5);
    });
  });

  describe('ComparePlayersDto', () => {
    it('accepts 2 to 4 unique comma-separated player IDs', async () => {
      const dto = (await pipe.transform(
        { ids: 'seed-player-01, seed-player-02 ,seed-player-03' },
        { type: 'query', metatype: ComparePlayersDto },
      )) as ComparePlayersDto;

      expect(dto.ids).toEqual([
        'seed-player-01',
        'seed-player-02',
        'seed-player-03',
      ]);
    });

    it('rejects fewer than 2 distinct IDs (including duplicates)', async () => {
      await expect(
        pipe.transform(
          { ids: 'seed-player-01,seed-player-01' },
          { type: 'query', metatype: ComparePlayersDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects more than 4 player IDs', async () => {
      await expect(
        pipe.transform(
          { ids: 'p1,p2,p3,p4,p5' },
          { type: 'query', metatype: ComparePlayersDto },
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('PlayersService', () => {
    const findUniqueMock = vi.fn();
    const findFirstMock = vi.fn();
    const findManyMock = vi.fn();
    const countMock = vi.fn();

    const prismaMock = {
      player: {
        findUnique: findUniqueMock,
        findFirst: findFirstMock,
        findMany: findManyMock,
        count: countMock,
      },
    } as unknown as PrismaService;

    const service = new PlayersService(prismaMock);

    beforeEach(() => {
      findUniqueMock.mockReset();
      findFirstMock.mockReset();
      findManyMock.mockReset();
      countMock.mockReset();
    });

    it('throws NotFoundException when player profile is missing or belongs to another workspace', async () => {
      findFirstMock.mockResolvedValue(null);
      await expect(service.findOne('non-existent', 'ws-a')).rejects.toThrow(
        NotFoundException,
      );
      expect(findFirstMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            AND: [
              { id: 'non-existent' },
              { OR: [{ workspaceId: null }, { workspaceId: 'ws-a' }] },
            ],
          },
        }),
      );
    });

    it('preserves caller ID order and flags low-sample players in comparePlayers', async () => {
      const makeRecord = (
        id: string,
        minutesPlayed: number,
        workspaceId: string | null = null,
      ) => ({
        id,
        workspaceId,
        fullName: `Player ${id}`,
        dateOfBirth: new Date('2004-05-01T00:00:00Z'),
        nationality: 'Algeria',
        primaryPosition: 'CDM',
        secondaryPositions: ['CM'],
        heightCm: 180,
        preferredFoot: PreferredFoot.RIGHT,
        currentClubId: 'club-1',
        marketValueEur: 800000,
        contractExpiresAt: null,
        imageUrl: null,
        dataSource: 'SYNTHETIC_DEMO_SEED',
        sourceUrl: null,
        isSynthetic: true,
        dataConfidence: 0.85,
        dataUpdatedAt: new Date('2026-11-25T12:00:00Z'),
        createdAt: new Date(),
        updatedAt: new Date(),
        currentClub: {
          id: 'club-1',
          name: 'Paradou AC',
          shortName: 'PAC',
          country: 'Algeria',
          competitionId: 'comp-1',
          competition: {
            id: 'comp-1',
            name: 'Algerian Ligue Professionnelle 1',
            shortName: 'Ligue Pro 1',
          },
        },
        seasonStats: [
          {
            id: `stat-${id}`,
            appearances: 10,
            starts: 9,
            minutesPlayed,
            goals: 1,
            assists: 2,
            expectedGoals: 1.1,
            expectedAssists: 1.8,
            progressivePasses: 70,
            progressiveCarries: 30,
            pressures: 150,
            interceptions: 22,
            tacklesWon: 20,
            aerialDuelsWon: 14,
            aerialDuelsTotal: 24,
            per90Metrics: { progressivePassesPer90: 7.0 },
            percentiles: { progressivePassesPer90: 88 },
            scoutIqRating: 84.5,
            sampleSizeSufficient: minutesPlayed >= 900,
            dataSource: 'SYNTHETIC_DEMO_SEED',
            isSynthetic: true,
            dataConfidence: 0.85,
            updatedAt: new Date('2026-11-25T12:00:00Z'),
            season: { id: 's1', label: '2025/2026', isCurrent: true },
            club: { id: 'club-1', name: 'Paradou AC', shortName: 'PAC' },
            competition: {
              id: 'comp-1',
              name: 'Algerian Ligue Professionnelle 1',
              shortName: 'Ligue Pro 1',
            },
          },
        ],
      });

      findManyMock.mockResolvedValue([
        makeRecord('p2', 450, 'ws-a'),
        makeRecord('p1', 1800, null),
      ]);

      const result = await service.comparePlayers(['p1', 'p2'], 'ws-a');
      expect(result.players.map((p) => p.id)).toEqual(['p1', 'p2']);
      expect(result.players[0].scope).toBe('GLOBAL_CATALOG');
      expect(result.players[1].scope).toBe('CLUB_PRIVATE');
      expect(result.comparisonContext.count).toBe(2);
      expect(result.comparisonContext.hasLowSamplePlayer).toBe(true);
    });

    it('throws NotFoundException if any compared player ID does not exist', async () => {
      findManyMock.mockResolvedValue([]);
      await expect(
        service.comparePlayers(['p1', 'missing'], 'ws-a'),
      ).rejects.toThrow(NotFoundException);
    });

    it('builds 4 discovery cohorts excluding sub-270-minute samples and capping at 4 per cohort', async () => {
      const makeCandidate = (
        id: string,
        birthYear: number,
        minutesPlayed: number,
        overrides: {
          scoutIqRating?: number;
          progressivePasses?: number;
          expectedGoals?: number;
          expectedAssists?: number;
          tacklesWon?: number;
          interceptions?: number;
        } = {},
      ) => ({
        id,
        workspaceId: null,
        fullName: `Player ${id}`,
        dateOfBirth: new Date(`${birthYear}-05-01T00:00:00Z`),
        nationality: 'Algeria',
        primaryPosition: 'CM',
        secondaryPositions: [],
        heightCm: 180,
        preferredFoot: PreferredFoot.RIGHT,
        currentClubId: 'club-1',
        marketValueEur: 800000,
        contractExpiresAt: null,
        imageUrl: null,
        dataSource: 'SYNTHETIC_DEMO_SEED',
        sourceUrl: null,
        isSynthetic: true,
        dataConfidence: 0.9,
        dataUpdatedAt: new Date('2026-11-25T12:00:00Z'),
        createdAt: new Date(),
        updatedAt: new Date(),
        currentClub: {
          id: 'club-1',
          name: 'Paradou AC',
          shortName: 'PAC',
          country: 'Algeria',
          competitionId: 'comp-1',
          competition: {
            id: 'comp-1',
            name: 'Algerian Ligue Professionnelle 1',
            shortName: 'Ligue Pro 1',
          },
        },
        seasonStats: [
          {
            id: `stat-${id}`,
            appearances: 15,
            starts: 14,
            minutesPlayed,
            goals: 3,
            assists: 2,
            expectedGoals: overrides.expectedGoals ?? 2.0,
            expectedAssists: overrides.expectedAssists ?? 1.5,
            progressivePasses: overrides.progressivePasses ?? 60,
            progressiveCarries: 30,
            pressures: 150,
            interceptions: overrides.interceptions ?? 15,
            tacklesWon: overrides.tacklesWon ?? 18,
            aerialDuelsWon: 14,
            aerialDuelsTotal: 24,
            per90Metrics: null,
            percentiles: null,
            scoutIqRating: overrides.scoutIqRating ?? 80,
            sampleSizeSufficient: minutesPlayed >= 900,
            dataSource: 'SYNTHETIC_DEMO_SEED',
            isSynthetic: true,
            dataConfidence: 0.9,
            updatedAt: new Date('2026-11-25T12:00:00Z'),
            season: { id: 's1', label: '2025/2026', isCurrent: true },
            club: { id: 'club-1', name: 'Paradou AC', shortName: 'PAC' },
            competition: {
              id: 'comp-1',
              name: 'Algerian Ligue Professionnelle 1',
              shortName: 'Ligue Pro 1',
            },
          },
        ],
      });

      findManyMock.mockResolvedValue([
        // Excluded due to minutesPlayed < 270 despite huge per-90 noise
        makeCandidate('noisy-u21', 2007, 90, {
          scoutIqRating: 99,
          progressivePasses: 50,
        }),
        makeCandidate('u21-top', 2006, 1800, {
          scoutIqRating: 89.4,
          progressivePasses: 140,
        }),
        makeCandidate('pass-king', 2000, 900, {
          scoutIqRating: 85.0,
          progressivePasses: 100, // 10.0/90
        }),
        makeCandidate('clinical-9', 2001, 900, {
          expectedGoals: 6.0,
          expectedAssists: 3.0, // 0.90/90
        }),
        makeCandidate('ball-winner', 2002, 900, {
          tacklesWon: 40,
          interceptions: 35, // 7.50/90
        }),
        makeCandidate('extra-1', 2006, 1200, { scoutIqRating: 82 }),
        makeCandidate('extra-2', 2006, 1200, { scoutIqRating: 81 }),
        makeCandidate('extra-3', 2006, 1200, { scoutIqRating: 79 }),
        makeCandidate('extra-4', 2006, 1200, { scoutIqRating: 77 }),
      ]);

      const discovery = await service.getDiscoveryCohorts('ws-a');

      expect(discovery.minMinutesThreshold).toBe(270);
      expect(discovery.u21Talents).toHaveLength(4);
      expect(discovery.u21Talents[0].id).toBe('u21-top');
      expect(
        discovery.u21Talents.some((p) => p.id === 'noisy-u21'),
      ).toBe(false);
      expect(discovery.progressivePassers[0].id).toBe('pass-king');
      expect(discovery.progressivePassers[0].highlightMetric).toEqual({
        key: 'progressivePassesPer90',
        value: 100,
        per90: 10,
      });
      expect(discovery.clinicalAttackers[0].id).toBe('clinical-9');
      expect(discovery.ballWinners[0].id).toBe('ball-winner');
    });

    it('applies EXPIRING_6M and FREE_AGENT contractStatus filters cleanly in findAll', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const freeAgentDto = new QueryPlayersDto();
      freeAgentDto.contractStatus = 'FREE_AGENT';
      await service.findAll('ws-a', freeAgentDto);

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            AND: expect.arrayContaining([
              expect.objectContaining({
                AND: expect.arrayContaining([
                  expect.objectContaining({
                    OR: expect.arrayContaining([
                      { contractExpiresAt: null },
                      expect.objectContaining({
                        contractExpiresAt: expect.objectContaining({
                          lte: expect.any(Date),
                        }),
                      }),
                    ]),
                  }),
                ]),
              }),
            ]),
          }),
        }),
      );

      findManyMock.mockClear();
      const expiringDto = new QueryPlayersDto();
      expiringDto.contractStatus = 'EXPIRING_6M';
      await service.findAll('ws-a', expiringDto);

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            AND: expect.arrayContaining([
              expect.objectContaining({
                AND: expect.arrayContaining([
                  expect.objectContaining({
                    contractExpiresAt: expect.objectContaining({
                      gt: expect.any(Date),
                      lte: expect.any(Date),
                    }),
                  }),
                ]),
              }),
            ]),
          }),
        }),
      );
    });

    it('ranks similar players by normalized 7-metric cosine similarity and flags Moneyball bargains', async () => {
      const makeProfile = (
        id: string,
        opts: {
          birthYear: number;
          marketValueEur: number;
          goalsPer90: number;
          xgPer90: number;
          assistsPer90: number;
          xaPer90: number;
          progressivePassesPer90: number;
          tacklesWonPer90: number;
          interceptionsPer90: number;
        },
      ) => ({
        id,
        workspaceId: null,
        fullName: `Player ${id}`,
        dateOfBirth: new Date(`${opts.birthYear}-04-01T00:00:00Z`),
        nationality: 'Algeria',
        primaryPosition: 'CDM',
        secondaryPositions: ['CM'],
        heightCm: 180,
        preferredFoot: PreferredFoot.RIGHT,
        currentClubId: 'club-1',
        marketValueEur: opts.marketValueEur,
        contractExpiresAt: null,
        imageUrl: null,
        dataSource: 'SYNTHETIC_DEMO_SEED',
        sourceUrl: null,
        isSynthetic: true,
        dataConfidence: 0.9,
        dataUpdatedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        currentClub: {
          id: 'club-1',
          name: 'Paradou AC',
          shortName: 'PAC',
          country: 'Algeria',
          competitionId: 'comp-1',
          competition: {
            id: 'comp-1',
            name: 'Algerian Ligue 1',
            shortName: 'Ligue 1',
          },
        },
        seasonStats: [
          {
            id: `stat-${id}`,
            appearances: 20,
            starts: 19,
            minutesPlayed: 1710,
            goals: 2,
            assists: 4,
            expectedGoals: 2.0,
            expectedAssists: 3.5,
            progressivePasses: 120,
            progressiveCarries: 50,
            pressures: 300,
            interceptions: 35,
            tacklesWon: 40,
            aerialDuelsWon: 30,
            aerialDuelsTotal: 50,
            per90Metrics: {
              goalsPer90: opts.goalsPer90,
              xgPer90: opts.xgPer90,
              assistsPer90: opts.assistsPer90,
              xaPer90: opts.xaPer90,
              progressivePassesPer90: opts.progressivePassesPer90,
              tacklesWonPer90: opts.tacklesWonPer90,
              interceptionsPer90: opts.interceptionsPer90,
            },
            percentiles: null,
            scoutIqRating: 82.0,
            sampleSizeSufficient: true,
            dataSource: 'SYNTHETIC_DEMO_SEED',
            isSynthetic: true,
            dataConfidence: 0.9,
            updatedAt: new Date(),
            season: { id: 's1', label: '2025/2026', isCurrent: true },
            club: { id: 'club-1', name: 'Paradou AC', shortName: 'PAC' },
            competition: {
              id: 'comp-1',
              name: 'Algerian Ligue 1',
              shortName: 'Ligue 1',
            },
          },
        ],
      });

      const target = makeProfile('target-cdm', {
        birthYear: 2000,
        marketValueEur: 2000000,
        goalsPer90: 0.1,
        xgPer90: 0.12,
        assistsPer90: 0.2,
        xaPer90: 0.18,
        progressivePassesPer90: 6.5,
        tacklesWonPer90: 2.2,
        interceptionsPer90: 1.9,
      });

      // Nearly identical statistical vector, younger & cheaper -> top match + Moneyball Bargain
      const bargainClone = makeProfile('bargain-cdm', {
        birthYear: 2004,
        marketValueEur: 750000,
        goalsPer90: 0.1,
        xgPer90: 0.12,
        assistsPer90: 0.2,
        xaPer90: 0.18,
        progressivePassesPer90: 6.4,
        tacklesWonPer90: 2.15,
        interceptionsPer90: 1.88,
      });

      // Divergent profile (high goals/xg, zero defensive metrics)
      const divergent = makeProfile('divergent-mid', {
        birthYear: 2001,
        marketValueEur: 2500000,
        goalsPer90: 0.8,
        xgPer90: 0.75,
        assistsPer90: 0.05,
        xaPer90: 0.04,
        progressivePassesPer90: 1.0,
        tacklesWonPer90: 0.1,
        interceptionsPer90: 0.1,
      });

      findFirstMock.mockResolvedValue(target);
      findManyMock.mockResolvedValue([divergent, bargainClone]);

      const res = await service.findSimilarPlayers('target-cdm', 'ws-a', 5);
      expect(res.target.id).toBe('target-cdm');
      expect(res.similarPlayers).toHaveLength(2);
      expect(res.similarPlayers[0].id).toBe('bargain-cdm');
      expect(res.similarPlayers[0].similarityScore).toBeGreaterThanOrEqual(99);
      expect(res.similarPlayers[0].isMoneyballBargain).toBe(true);
      expect(res.similarPlayers[0].isYounger).toBe(true);
      expect(res.similarPlayers[0].isLowerValue).toBe(true);
      expect(res.similarPlayers[1].id).toBe('divergent-mid');
      expect(res.similarPlayers[1].similarityScore).toBeLessThan(
        res.similarPlayers[0].similarityScore,
      );
    });
  });
});
