import { Injectable, Optional } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { parseOptionalCsvDate } from '../../common/utils/csv.util.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SubscriptionEnforcementService } from '../billing/subscription-enforcement.service.js';
import type {
  ImportablePosition,
  ImportPlayerRecordDto,
  ImportPlayersDto,
} from './dto/import-players.dto.js';

export type PeerGroup = 'CB' | 'FB' | 'DM_CM' | 'AM_W' | 'ST';

export interface Per90MetricsRecord {
  goalsPer90: number;
  assistsPer90: number;
  xgPer90: number;
  xaPer90: number;
  progressivePassesPer90: number;
  progressiveCarriesPer90: number;
  pressuresPer90: number;
  interceptionsPer90: number;
  tacklesWonPer90: number;
  aerialWinPct: number;
}

export interface ImportPlayersSummary {
  createdPlayers: number;
  updatedPlayers: number;
  statsUpserted: number;
  warnings: string[];
}

export interface CsvTemplateResponse {
  filename: string;
  headers: string[];
  sampleRow: Record<string, string | number>;
  csv: string;
}

const TEMPLATE_HEADERS = [
  'fullName',
  'age',
  'nationality',
  'primaryPosition',
  'clubName',
  'competitionName',
  'seasonLabel',
  'appearances',
  'starts',
  'minutesPlayed',
  'goals',
  'assists',
  'xg',
  'xa',
  'progressivePasses',
  'progressiveCarries',
  'tacklesWon',
  'interceptions',
  'aerialsWon',
  'aerialsTotal',
  'pressures',
  'contractExpiresAt',
];

const SAMPLE_TEMPLATE_ROW: Record<string, string | number> = {
  fullName: 'Sofiane Demo Prospect',
  age: 21,
  nationality: 'Algeria',
  primaryPosition: 'CDM',
  clubName: 'MC Alger',
  competitionName: 'Algerian Ligue Professionnelle 1',
  seasonLabel: '2025/2026',
  appearances: 22,
  starts: 19,
  minutesPlayed: 1680,
  goals: 2,
  assists: 4,
  xg: 1.9,
  xa: 3.6,
  progressivePasses: 118,
  progressiveCarries: 64,
  tacklesWon: 41,
  interceptions: 36,
  aerialsWon: 29,
  aerialsTotal: 46,
  pressures: 342,
  contractExpiresAt: '2027-06-30',
};

const SAMPLE_MIN_MINUTES_SUFFICIENT = 450;

export function toPeerGroup(position: string): PeerGroup {
  const pos = position.trim().toUpperCase();
  if (pos === 'CB') return 'CB';
  if (pos === 'LB' || pos === 'RB') return 'FB';
  if (pos === 'CDM' || pos === 'CM') return 'DM_CM';
  if (pos === 'CAM' || pos === 'RW' || pos === 'LW') return 'AM_W';
  return 'ST';
}

function peerGroupPositions(group: PeerGroup): ImportablePosition[] {
  switch (group) {
    case 'CB':
      return ['CB'];
    case 'FB':
      return ['LB', 'RB'];
    case 'DM_CM':
      return ['CDM', 'CM'];
    case 'AM_W':
      return ['CAM', 'RW', 'LW'];
    case 'ST':
      return ['ST'];
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computePer90Metrics(
  record: Pick<
    ImportPlayerRecordDto,
    | 'minutesPlayed'
    | 'goals'
    | 'assists'
    | 'xg'
    | 'xa'
    | 'progressivePasses'
    | 'progressiveCarries'
    | 'pressures'
    | 'interceptions'
    | 'tacklesWon'
    | 'aerialsWon'
    | 'aerialsTotal'
  >,
): Per90MetricsRecord {
  const nineties = record.minutesPlayed / 90;
  const safeDiv = (val: number) => (nineties > 0 ? round2(val / nineties) : 0);
  const aerialWinPct =
    record.aerialsTotal > 0
      ? round2((record.aerialsWon / record.aerialsTotal) * 100)
      : 0;

  return {
    goalsPer90: safeDiv(record.goals),
    assistsPer90: safeDiv(record.assists),
    xgPer90: safeDiv(record.xg),
    xaPer90: safeDiv(record.xa),
    progressivePassesPer90: safeDiv(record.progressivePasses),
    progressiveCarriesPer90: safeDiv(record.progressiveCarries),
    pressuresPer90: safeDiv(record.pressures),
    interceptionsPer90: safeDiv(record.interceptions),
    tacklesWonPer90: safeDiv(record.tacklesWon),
    aerialWinPct,
  };
}

export function computeDataConfidence(minutesPlayed: number): number {
  if (minutesPlayed <= 0) return 0.25;
  const normalized = Math.min(minutesPlayed, 1800) / 1800;
  return round2(Math.min(0.98, Math.max(0.35, 0.35 + normalized * 0.63)));
}

export function percentileRank(value: number, peerValues: number[]): number {
  if (peerValues.length <= 1) return 50;
  const below = peerValues.filter((v) => v < value).length;
  const equal = peerValues.filter((v) => v === value).length;
  const raw = ((below + 0.5 * (equal - 1)) / (peerValues.length - 1)) * 100;
  return Math.max(1, Math.min(99, Math.round(raw)));
}

export function computeScoutIqRating(
  group: PeerGroup,
  percentiles: Record<keyof Per90MetricsRecord, number>,
  sampleSizeSufficient: boolean,
): number {
  let roleComposite = 50;

  if (group === 'CB') {
    roleComposite =
      percentiles.aerialWinPct * 0.3 +
      percentiles.interceptionsPer90 * 0.25 +
      percentiles.tacklesWonPer90 * 0.25 +
      percentiles.progressivePassesPer90 * 0.2;
  } else if (group === 'FB') {
    roleComposite =
      percentiles.progressiveCarriesPer90 * 0.25 +
      percentiles.xaPer90 * 0.25 +
      percentiles.tacklesWonPer90 * 0.25 +
      percentiles.pressuresPer90 * 0.25;
  } else if (group === 'DM_CM') {
    roleComposite =
      percentiles.progressivePassesPer90 * 0.3 +
      percentiles.interceptionsPer90 * 0.25 +
      percentiles.pressuresPer90 * 0.25 +
      percentiles.progressiveCarriesPer90 * 0.2;
  } else if (group === 'AM_W') {
    roleComposite =
      percentiles.xaPer90 * 0.3 +
      percentiles.progressiveCarriesPer90 * 0.3 +
      percentiles.xgPer90 * 0.2 +
      percentiles.progressivePassesPer90 * 0.2;
  } else {
    roleComposite =
      percentiles.xgPer90 * 0.35 +
      percentiles.goalsPer90 * 0.25 +
      percentiles.xaPer90 * 0.2 +
      percentiles.aerialWinPct * 0.2;
  }

  const samplePenalty = sampleSizeSufficient ? 0 : -6.5;
  return round2(
    Math.max(58, Math.min(94, 62 + roleComposite * 0.3 + samplePenalty)),
  );
}

function parseSeasonYears(seasonLabel: string): {
  startYear: number;
  endYear: number;
} {
  const match = seasonLabel.match(/(\d{4})\s*[/-]\s*(\d{2,4})/);
  if (match?.[1] && match?.[2]) {
    const startYear = Number.parseInt(match[1], 10);
    const rawEnd = match[2];
    const endYear =
      rawEnd.length === 2
        ? Number.parseInt(`${match[1].slice(0, 2)}${rawEnd}`, 10)
        : Number.parseInt(rawEnd, 10);
    return { startYear, endYear };
  }

  const singleYear = seasonLabel.match(/(\d{4})/);
  if (singleYear?.[1]) {
    const startYear = Number.parseInt(singleYear[1], 10);
    return { startYear, endYear: startYear + 1 };
  }

  const currentYear = new Date().getUTCFullYear();
  return { startYear: currentYear, endYear: currentYear + 1 };
}

function estimateDateOfBirth(age?: number): Date | null {
  if (age === undefined || Number.isNaN(age)) return null;
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear() - age, 0, 1));
}

@Injectable()
export class ImportsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional()
    private readonly subscriptionEnforcement?: SubscriptionEnforcementService,
  ) {}

  getCsvTemplate(): CsvTemplateResponse {
    const headerLine = TEMPLATE_HEADERS.join(',');
    const sampleLine = TEMPLATE_HEADERS.map((key) =>
      String(SAMPLE_TEMPLATE_ROW[key] ?? ''),
    ).join(',');

    return {
      filename: 'scoutiq-players-template.csv',
      headers: TEMPLATE_HEADERS,
      sampleRow: SAMPLE_TEMPLATE_ROW,
      csv: `${headerLine}\n${sampleLine}\n`,
    };
  }

  async importPlayers(
    workspaceId: string,
    dto: ImportPlayersDto,
  ): Promise<ImportPlayersSummary> {
    const dataSource = dto.dataSource.trim();
    const sourceUrl = dto.sourceUrl?.trim() || null;
    const isSynthetic = dto.isSynthetic ?? false;
    const warnings: string[] = [];

    return this.prisma.$transaction(async (tx) => {
      let createdPlayers = 0;
      let updatedPlayers = 0;
      let statsUpserted = 0;

      const competitionCache = new Map<string, string>();
      const seasonCache = new Map<string, string>();
      const clubCache = new Map<string, string>();
      const cohortKeys = new Map<
        string,
        { seasonId: string; peerGroup: PeerGroup }
      >();

      for (let i = 0; i < dto.records.length; i += 1) {
        const record = dto.records[i];
        const rowNum = i + 1;
        const fullName = record.fullName.trim();
        const nationality = record.nationality.trim();
        const clubName = record.clubName.trim();
        const competitionName = record.competitionName.trim();
        const seasonLabel = record.seasonLabel.trim();

        let aerialsTotal = record.aerialsTotal;
        if (record.aerialsWon > aerialsTotal) {
          warnings.push(
            `Row ${rowNum} (${fullName}): aerialsWon (${record.aerialsWon}) exceeded aerialsTotal (${aerialsTotal}); clamped aerialsTotal to ${record.aerialsWon}.`,
          );
          aerialsTotal = record.aerialsWon;
        }

        if (record.starts > record.appearances) {
          warnings.push(
            `Row ${rowNum} (${fullName}): starts (${record.starts}) exceeded appearances (${record.appearances}).`,
          );
        }

        if (record.minutesPlayed < SAMPLE_MIN_MINUTES_SUFFICIENT) {
          warnings.push(
            `Row ${rowNum} (${fullName}): low sample minutes (${record.minutesPlayed} < ${SAMPLE_MIN_MINUTES_SUFFICIENT}); sampleSizeSufficient flagged false.`,
          );
        }

        // 1. Upsert / Resolve Competition
        const compCacheKey = competitionName.toLowerCase();
        let competitionId = competitionCache.get(compCacheKey);
        if (!competitionId) {
          const existingComp = await tx.competition.findFirst({
            where: {
              name: { equals: competitionName, mode: 'insensitive' },
            },
            select: { id: true },
          });
          if (existingComp) {
            competitionId = existingComp.id;
          } else {
            const createdComp = await tx.competition.create({
              data: {
                name: competitionName,
                country: nationality,
                dataSource,
                isSynthetic,
              },
              select: { id: true },
            });
            competitionId = createdComp.id;
          }
          competitionCache.set(compCacheKey, competitionId);
        }

        // 2. Upsert / Resolve Season
        let seasonId = seasonCache.get(seasonLabel);
        if (!seasonId) {
          const { startYear, endYear } = parseSeasonYears(seasonLabel);
          const season = await tx.season.upsert({
            where: { label: seasonLabel },
            update: {},
            create: {
              label: seasonLabel,
              startYear,
              endYear,
              isCurrent: false,
            },
            select: { id: true },
          });
          seasonId = season.id;
          seasonCache.set(seasonLabel, seasonId);
        }

        // 3. Upsert / Resolve Club
        const clubCacheKey = clubName.toLowerCase();
        let clubId = clubCache.get(clubCacheKey);
        if (!clubId) {
          const existingClub = await tx.club.findFirst({
            where: {
              name: { equals: clubName, mode: 'insensitive' },
            },
            select: { id: true, competitionId: true },
          });
          if (existingClub) {
            clubId = existingClub.id;
            if (!existingClub.competitionId) {
              await tx.club.update({
                where: { id: existingClub.id },
                data: { competitionId },
              });
            }
          } else {
            const createdClub = await tx.club.create({
              data: {
                name: clubName,
                country: nationality,
                competitionId,
                dataSource,
                isSynthetic,
              },
              select: { id: true },
            });
            clubId = createdClub.id;
          }
          clubCache.set(clubCacheKey, clubId);
        }

        // 4. Compute metrics & provenance
        const per90Metrics = computePer90Metrics({
          minutesPlayed: record.minutesPlayed,
          goals: record.goals,
          assists: record.assists,
          xg: record.xg,
          xa: record.xa,
          progressivePasses: record.progressivePasses,
          progressiveCarries: record.progressiveCarries,
          pressures: record.pressures,
          interceptions: record.interceptions,
          tacklesWon: record.tacklesWon,
          aerialsWon: record.aerialsWon,
          aerialsTotal,
        });
        const sampleSizeSufficient =
          record.minutesPlayed >= SAMPLE_MIN_MINUTES_SUFFICIENT;
        const dataConfidence = computeDataConfidence(record.minutesPlayed);
        const estimatedDob = estimateDateOfBirth(record.age);
        const parsedContractExpiry = parseOptionalCsvDate(
          record.contractExpiresAt,
        );

        // 5. Deduplicate & Upsert Player scoped strictly to (fullName, club, workspaceId)
        const existingPlayer = await tx.player.findFirst({
          where: {
            workspaceId,
            fullName: { equals: fullName, mode: 'insensitive' },
            OR: [
              { currentClubId: clubId },
              {
                currentClub: {
                  name: { equals: clubName, mode: 'insensitive' },
                },
              },
            ],
          },
          select: { id: true, dateOfBirth: true },
        });

        let playerId: string;
        if (existingPlayer) {
          const updated = await tx.player.update({
            where: { id: existingPlayer.id },
            data: {
              nationality,
              primaryPosition: record.primaryPosition,
              currentClubId: clubId,
              dateOfBirth: existingPlayer.dateOfBirth ?? estimatedDob,
              ...(parsedContractExpiry !== undefined &&
              parsedContractExpiry !== null
                ? { contractExpiresAt: parsedContractExpiry }
                : {}),
              dataSource,
              sourceUrl,
              isSynthetic,
              dataConfidence,
              dataUpdatedAt: new Date(),
            },
            select: { id: true },
          });
          playerId = updated.id;
          updatedPlayers += 1;
        } else {
          const created = await tx.player.create({
            data: {
              workspaceId,
              fullName,
              dateOfBirth: estimatedDob,
              nationality,
              primaryPosition: record.primaryPosition,
              secondaryPositions: [],
              currentClubId: clubId,
              contractExpiresAt:
                parsedContractExpiry instanceof Date
                  ? parsedContractExpiry
                  : null,
              dataSource,
              sourceUrl,
              isSynthetic,
              dataConfidence,
              dataUpdatedAt: new Date(),
            },
            select: { id: true },
          });
          playerId = created.id;
          createdPlayers += 1;
        }

        // 6. Upsert PlayerSeasonStat
        await tx.playerSeasonStat.upsert({
          where: {
            playerId_seasonId_clubId_competitionId: {
              playerId,
              seasonId,
              clubId,
              competitionId,
            },
          },
          update: {
            appearances: record.appearances,
            starts: record.starts,
            minutesPlayed: record.minutesPlayed,
            goals: record.goals,
            assists: record.assists,
            expectedGoals: record.xg,
            expectedAssists: record.xa,
            progressivePasses: record.progressivePasses,
            progressiveCarries: record.progressiveCarries,
            pressures: record.pressures,
            interceptions: record.interceptions,
            tacklesWon: record.tacklesWon,
            aerialDuelsWon: record.aerialsWon,
            aerialDuelsTotal: aerialsTotal,
            per90Metrics: per90Metrics as unknown as Prisma.InputJsonValue,
            sampleSizeSufficient,
            dataSource,
            dataConfidence,
            isSynthetic,
          },
          create: {
            playerId,
            seasonId,
            clubId,
            competitionId,
            appearances: record.appearances,
            starts: record.starts,
            minutesPlayed: record.minutesPlayed,
            goals: record.goals,
            assists: record.assists,
            expectedGoals: record.xg,
            expectedAssists: record.xa,
            progressivePasses: record.progressivePasses,
            progressiveCarries: record.progressiveCarries,
            pressures: record.pressures,
            interceptions: record.interceptions,
            tacklesWon: record.tacklesWon,
            aerialDuelsWon: record.aerialsWon,
            aerialDuelsTotal: aerialsTotal,
            per90Metrics: per90Metrics as unknown as Prisma.InputJsonValue,
            sampleSizeSufficient,
            dataSource,
            dataConfidence,
            isSynthetic,
          },
        });
        statsUpserted += 1;

        const group = toPeerGroup(record.primaryPosition);
        cohortKeys.set(`${seasonId}:${group}`, { seasonId, peerGroup: group });
      }

      // Enforce private player quota before committing newly created club-private records
      if (createdPlayers > 0) {
        await this.subscriptionEnforcement?.assertPrivatePlayerCapacity(
          workspaceId,
          createdPlayers,
        );
      }

      // 7. Recalculate position-grouped percentiles & ScoutIQ rating across each affected cohort
      for (const { seasonId, peerGroup } of cohortKeys.values()) {
        await this.recalculateCohortPercentiles(
          tx,
          workspaceId,
          seasonId,
          peerGroup,
        );
      }

      return {
        createdPlayers,
        updatedPlayers,
        statsUpserted,
        warnings,
      };
    });
  }

  private async recalculateCohortPercentiles(
    tx: Prisma.TransactionClient,
    workspaceId: string,
    seasonId: string,
    peerGroup: PeerGroup,
  ): Promise<void> {
    const positions = peerGroupPositions(peerGroup);
    const cohortRows = await tx.playerSeasonStat.findMany({
      where: {
        seasonId,
        player: {
          primaryPosition: { in: positions },
          OR: [{ workspaceId: null }, { workspaceId }],
        },
      },
      select: {
        id: true,
        per90Metrics: true,
        sampleSizeSufficient: true,
        player: {
          select: {
            workspaceId: true,
          },
        },
      },
    });

    if (cohortRows.length === 0) return;

    const metricKeys: Array<keyof Per90MetricsRecord> = [
      'goalsPer90',
      'assistsPer90',
      'xgPer90',
      'xaPer90',
      'progressivePassesPer90',
      'progressiveCarriesPer90',
      'pressuresPer90',
      'interceptionsPer90',
      'tacklesWonPer90',
      'aerialWinPct',
    ];

    const parsedRows = cohortRows.map((row) => {
      const m = (row.per90Metrics ?? {}) as Partial<Per90MetricsRecord>;
      return {
        id: row.id,
        ownerWorkspaceId: row.player?.workspaceId,
        sampleSizeSufficient: row.sampleSizeSufficient,
        metrics: {
          goalsPer90: Number(m.goalsPer90 ?? 0),
          assistsPer90: Number(m.assistsPer90 ?? 0),
          xgPer90: Number(m.xgPer90 ?? 0),
          xaPer90: Number(m.xaPer90 ?? 0),
          progressivePassesPer90: Number(m.progressivePassesPer90 ?? 0),
          progressiveCarriesPer90: Number(m.progressiveCarriesPer90 ?? 0),
          pressuresPer90: Number(m.pressuresPer90 ?? 0),
          interceptionsPer90: Number(m.interceptionsPer90 ?? 0),
          tacklesWonPer90: Number(m.tacklesWonPer90 ?? 0),
          aerialWinPct: Number(m.aerialWinPct ?? 0),
        } satisfies Per90MetricsRecord,
      };
    });

    const peerArrays = new Map<keyof Per90MetricsRecord, number[]>();
    for (const key of metricKeys) {
      peerArrays.set(
        key,
        parsedRows.map((r) => r.metrics[key]),
      );
    }

    for (const row of parsedRows) {
      // Never mutate shared Global Catalog player ratings from a club-private import
      if (row.ownerWorkspaceId !== undefined && row.ownerWorkspaceId !== workspaceId) {
        continue;
      }

      const numericPercentiles = {} as Record<keyof Per90MetricsRecord, number>;
      for (const key of metricKeys) {
        const distribution = peerArrays.get(key) ?? [];
        numericPercentiles[key] = percentileRank(
          row.metrics[key],
          distribution,
        );
      }

      const scoutIqRating = computeScoutIqRating(
        peerGroup,
        numericPercentiles,
        row.sampleSizeSufficient,
      );

      await tx.playerSeasonStat.update({
        where: { id: row.id },
        data: {
          percentiles: {
            peerGroup,
            ...numericPercentiles,
          } as unknown as Prisma.InputJsonValue,
          scoutIqRating,
        },
      });
    }
  }
}
