import { BadRequestException, Injectable } from '@nestjs/common';
import { PreferredFoot, type Prisma } from '@prisma/client';
import {
  parseCsvRecords,
  parseOptionalCsvDate,
} from '../../common/utils/csv.util.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  computeDataConfidence,
  computeScoutIqRating,
  type Per90MetricsRecord,
  percentileRank,
} from '../imports/imports.service.js';

export interface UploadedCsvFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface GlobalCsvImportRowError {
  row: number;
  fullName?: string;
  message: string;
}

export interface GlobalCsvImportSummary {
  totalRows: number;
  created: number;
  updated: number;
  skipped: number;
  errors: GlobalCsvImportRowError[];
}

export interface GlobalCsvTemplateResult {
  filename: string;
  headers: string[];
  csv: string;
}

const VALID_POSITIONS = new Set([
  'GK',
  'CB',
  'LB',
  'RB',
  'LWB',
  'RWB',
  'CDM',
  'CM',
  'CAM',
  'LM',
  'RM',
  'LW',
  'RW',
  'ST',
  'CF',
]);

const GLOBAL_TEMPLATE_HEADERS = [
  'fullName',
  'position',
  'club',
  'league',
  'nationality',
  'age',
  'preferredFoot',
  'marketValue',
  'minutesPlayed',
  'goalsPer90',
  'xgPer90',
  'assistsPer90',
  'xaPer90',
  'progressivePassesPer90',
  'tacklesPer90',
  'interceptionsPer90',
  'contractExpiresAt',
];

const GLOBAL_TEMPLATE_SAMPLE_ROWS: Array<Record<string, string | number>> = [
  {
    fullName: 'Sofiane Demo Midfielder',
    position: 'CDM',
    club: 'MC Alger',
    league: 'Ligue 1 Pro',
    nationality: 'Algeria',
    age: 22,
    preferredFoot: 'RIGHT',
    marketValue: 1500000,
    minutesPlayed: 1680,
    goalsPer90: 0.11,
    xgPer90: 0.1,
    assistsPer90: 0.21,
    xaPer90: 0.19,
    progressivePassesPer90: 6.32,
    tacklesPer90: 2.2,
    interceptionsPer90: 1.93,
    contractExpiresAt: '2027-06-30',
  },
  {
    fullName: 'Karim Demo Striker',
    position: 'ST',
    club: 'Raja CA',
    league: 'Botola Pro',
    nationality: 'Morocco',
    age: 21,
    preferredFoot: 'LEFT',
    marketValue: 2200000,
    minutesPlayed: 1530,
    goalsPer90: 0.53,
    xgPer90: 0.48,
    assistsPer90: 0.18,
    xaPer90: 0.15,
    progressivePassesPer90: 2.45,
    tacklesPer90: 0.65,
    interceptionsPer90: 0.4,
    contractExpiresAt: '',
  },
];

const SAMPLE_MIN_MINUTES = 450;
const DEFAULT_GLOBAL_CSV_SOURCE = 'PLATFORM_ADMIN_CSV';
const DEFAULT_SEASON_LABEL = '2025/2026';

type CohortGroup = 'GK' | 'CB' | 'FB' | 'DM_CM' | 'AM_W' | 'ST';

interface NormalizedGlobalCsvRow {
  rowNumber: number;
  fullName: string;
  primaryPosition: string;
  clubName: string | null;
  leagueName: string | null;
  nationality: string;
  age?: number;
  preferredFoot: PreferredFoot | null;
  marketValueEur: number | null;
  contractExpiresAt?: Date | null;
  minutesPlayed: number;
  goalsPer90?: number;
  xgPer90?: number;
  assistsPer90?: number;
  xaPer90?: number;
  progressivePassesPer90?: number;
  tacklesWonPer90?: number;
  interceptionsPer90?: number;
  scoutIqRating?: number;
  seasonLabel: string;
  dataSource: string;
  isSynthetic: boolean;
  hasStatFields: boolean;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function estimateDateOfBirth(age?: number): Date | null {
  if (age === undefined || Number.isNaN(age)) return null;
  const currentYear = new Date().getUTCFullYear();
  return new Date(Date.UTC(currentYear - age, 0, 1));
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

  const year = new Date().getUTCFullYear();
  return { startYear: year, endYear: year + 1 };
}

function toCohortGroup(position: string): CohortGroup {
  const pos = position.trim().toUpperCase();
  if (pos === 'GK') return 'GK';
  if (pos === 'CB') return 'CB';
  if (pos === 'LB' || pos === 'RB' || pos === 'LWB' || pos === 'RWB') {
    return 'FB';
  }
  if (pos === 'CDM' || pos === 'CM') return 'DM_CM';
  if (
    pos === 'CAM' ||
    pos === 'RW' ||
    pos === 'LW' ||
    pos === 'RM' ||
    pos === 'LM'
  ) {
    return 'AM_W';
  }
  return 'ST';
}

function cohortPositions(group: CohortGroup): string[] {
  switch (group) {
    case 'GK':
      return ['GK'];
    case 'CB':
      return ['CB'];
    case 'FB':
      return ['LB', 'RB', 'LWB', 'RWB'];
    case 'DM_CM':
      return ['CDM', 'CM'];
    case 'AM_W':
      return ['CAM', 'RW', 'LW', 'RM', 'LM'];
    case 'ST':
      return ['ST', 'CF'];
  }
}

function parseOptionalInt(
  raw: string | undefined,
  field: string,
  min: number,
  max: number,
  issues: string[],
): number | undefined {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return undefined;
  if (!/^-?\d+$/.test(trimmed)) {
    issues.push(`${field} must be an integer`);
    return undefined;
  }
  const value = Number.parseInt(trimmed, 10);
  if (value < min || value > max) {
    issues.push(`${field} must be between ${min} and ${max}`);
    return undefined;
  }
  return value;
}

function parseOptionalFloat(
  raw: string | undefined,
  field: string,
  min: number,
  max: number,
  issues: string[],
): number | undefined {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return undefined;
  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    issues.push(`${field} must be a valid number`);
    return undefined;
  }
  if (value < min || value > max) {
    issues.push(`${field} must be between ${min} and ${max}`);
    return undefined;
  }
  return round2(value);
}

function parsePreferredFoot(
  raw: string | undefined,
  issues: string[],
): PreferredFoot | null {
  const trimmed = raw?.trim().toUpperCase() ?? '';
  if (!trimmed) return null;
  if (trimmed === 'LEFT' || trimmed === 'L') return PreferredFoot.LEFT;
  if (trimmed === 'RIGHT' || trimmed === 'R') return PreferredFoot.RIGHT;
  if (trimmed === 'BOTH' || trimmed === 'B') return PreferredFoot.BOTH;
  issues.push('preferredFoot must be LEFT, RIGHT, or BOTH');
  return null;
}

function buildCsvLookup(values: Record<string, string>): Map<string, string> {
  const map = new Map<string, string>();
  for (const [key, val] of Object.entries(values)) {
    map.set(key.trim().toLowerCase(), val.trim());
  }
  return map;
}

function pickField(lookup: Map<string, string>, ...keys: string[]): string {
  for (const key of keys) {
    const val = lookup.get(key.toLowerCase());
    if (val !== undefined && val !== '') {
      return val;
    }
  }
  return '';
}

function validateAndNormalizeRow(
  rowNumber: number,
  values: Record<string, string>,
): { row?: NormalizedGlobalCsvRow; error?: GlobalCsvImportRowError } {
  const lookup = buildCsvLookup(values);
  const issues: string[] = [];

  const fullName = pickField(lookup, 'fullName', 'name');
  if (!fullName || fullName.length < 2 || fullName.length > 120) {
    issues.push('fullName is required (2-120 characters)');
  }

  const positionRaw = pickField(
    lookup,
    'position',
    'primaryPosition',
  ).toUpperCase();
  if (!positionRaw || !VALID_POSITIONS.has(positionRaw)) {
    issues.push(
      `position must be one of ${Array.from(VALID_POSITIONS).join(', ')}`,
    );
  }

  const nationality = pickField(lookup, 'nationality');
  if (!nationality || nationality.length < 2 || nationality.length > 80) {
    issues.push('nationality is required (2-80 characters)');
  }

  const clubNameRaw = pickField(lookup, 'club', 'clubName');
  if (clubNameRaw.length > 120) {
    issues.push('club must not exceed 120 characters');
  }

  const leagueNameRaw = pickField(
    lookup,
    'league',
    'leagueName',
    'competitionName',
  );
  if (leagueNameRaw.length > 120) {
    issues.push('league must not exceed 120 characters');
  }

  const age = parseOptionalInt(lookup.get('age'), 'age', 14, 50, issues);
  const preferredFoot = parsePreferredFoot(
    lookup.get('preferredfoot'),
    issues,
  );
  const marketValueEur =
    parseOptionalInt(
      pickField(lookup, 'marketValue', 'marketValueEur'),
      'marketValue',
      0,
      500_000_000,
      issues,
    ) ?? null;

  const contractExpiresAtRaw = pickField(
    lookup,
    'contractExpiresAt',
    'contractExpiry',
  );
  const parsedContractExpiry = parseOptionalCsvDate(contractExpiresAtRaw);
  if (parsedContractExpiry === undefined) {
    issues.push('contractExpiresAt must be a valid YYYY-MM-DD date');
  }

  const rawMinutes = lookup.get('minutesplayed');
  const minutesPlayedParsed = parseOptionalInt(
    rawMinutes,
    'minutesPlayed',
    0,
    6000,
    issues,
  );

  const goalsPer90 = parseOptionalFloat(
    lookup.get('goalsper90'),
    'goalsPer90',
    0,
    10,
    issues,
  );
  const xgPer90 = parseOptionalFloat(
    lookup.get('xgper90'),
    'xgPer90',
    0,
    10,
    issues,
  );
  const assistsPer90 = parseOptionalFloat(
    lookup.get('assistsper90'),
    'assistsPer90',
    0,
    10,
    issues,
  );
  const xaPer90 = parseOptionalFloat(
    lookup.get('xaper90'),
    'xaPer90',
    0,
    10,
    issues,
  );
  const progressivePassesPer90 = parseOptionalFloat(
    lookup.get('progressivepassesper90'),
    'progressivePassesPer90',
    0,
    50,
    issues,
  );
  const tacklesWonPer90 = parseOptionalFloat(
    pickField(lookup, 'tacklesPer90', 'tacklesWonPer90'),
    'tacklesPer90',
    0,
    30,
    issues,
  );
  const interceptionsPer90 = parseOptionalFloat(
    lookup.get('interceptionsper90'),
    'interceptionsPer90',
    0,
    30,
    issues,
  );
  const scoutIqRating = parseOptionalFloat(
    lookup.get('scoutiqrating'),
    'scoutIqRating',
    1,
    100,
    issues,
  );

  if (issues.length > 0) {
    return {
      error: {
        row: rowNumber,
        ...(fullName ? { fullName } : {}),
        message: issues.join('; '),
      },
    };
  }

  const hasStatFields =
    minutesPlayedParsed !== undefined ||
    goalsPer90 !== undefined ||
    xgPer90 !== undefined ||
    assistsPer90 !== undefined ||
    xaPer90 !== undefined ||
    progressivePassesPer90 !== undefined ||
    tacklesWonPer90 !== undefined ||
    interceptionsPer90 !== undefined ||
    scoutIqRating !== undefined;

  const isSyntheticRaw = lookup.get('issynthetic')?.toLowerCase();
  const isSynthetic =
    isSyntheticRaw === 'true' || isSyntheticRaw === '1' || isSyntheticRaw === 'yes';

  return {
    row: {
      rowNumber,
      fullName,
      primaryPosition: positionRaw,
      clubName: clubNameRaw || null,
      leagueName: leagueNameRaw || null,
      nationality,
      age,
      preferredFoot,
      marketValueEur,
      ...(contractExpiresAtRaw !== ''
        ? {
            contractExpiresAt:
              parsedContractExpiry instanceof Date
                ? parsedContractExpiry
                : null,
          }
        : {}),
      minutesPlayed: minutesPlayedParsed ?? 0,
      goalsPer90,
      xgPer90,
      assistsPer90,
      xaPer90,
      progressivePassesPer90,
      tacklesWonPer90,
      interceptionsPer90,
      scoutIqRating,
      seasonLabel: pickField(lookup, 'seasonLabel', 'season') || DEFAULT_SEASON_LABEL,
      dataSource: pickField(lookup, 'dataSource') || DEFAULT_GLOBAL_CSV_SOURCE,
      isSynthetic,
      hasStatFields,
    },
  };
}

/**
 * Handles Global SaaS Catalog (`workspaceId = null`) CSV template generation and bulk upsert imports.
 */
@Injectable()
export class AdminCsvImportService {
  constructor(private readonly prisma: PrismaService) {}

  getTemplate(): GlobalCsvTemplateResult {
    const headerLine = GLOBAL_TEMPLATE_HEADERS.join(',');
    const sampleLines = GLOBAL_TEMPLATE_SAMPLE_ROWS.map((row) =>
      GLOBAL_TEMPLATE_HEADERS.map((header) => String(row[header] ?? '')).join(
        ',',
      ),
    );

    return {
      filename: 'scoutiq-global-players-template.csv',
      headers: GLOBAL_TEMPLATE_HEADERS,
      csv: `${headerLine}\n${sampleLines.join('\n')}\n`,
    };
  }

  async importGlobalCsv(
    file: UploadedCsvFile | undefined,
  ): Promise<GlobalCsvImportSummary> {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('A non-empty CSV file is required.');
    }

    const rawCsv = file.buffer.toString('utf-8');
    const parsed = parseCsvRecords(rawCsv);

    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      throw new BadRequestException(
        'CSV file must contain a header row and at least one player row.',
      );
    }

    const headerSet = new Set(
      parsed.headers.map((h) => h.trim().toLowerCase()),
    );
    const hasName = headerSet.has('fullname') || headerSet.has('name');
    const hasPosition =
      headerSet.has('position') || headerSet.has('primaryposition');
    const hasNationality = headerSet.has('nationality');

    if (!hasName || !hasPosition || !hasNationality) {
      throw new BadRequestException(
        'CSV header row is missing required columns (fullName, position, nationality).',
      );
    }

    const validRows: NormalizedGlobalCsvRow[] = [];
    const errors: GlobalCsvImportRowError[] = [];

    for (const rawRow of parsed.rows) {
      const outcome = validateAndNormalizeRow(rawRow.rowNumber, rawRow.values);
      if (outcome.error) {
        errors.push(outcome.error);
      } else if (outcome.row) {
        validRows.push(outcome.row);
      }
    }

    if (validRows.length === 0) {
      return {
        totalRows: parsed.rows.length,
        created: 0,
        updated: 0,
        skipped: errors.length,
        errors,
      };
    }

    const counts = await this.prisma.$transaction(
      async (tx) => {
        let created = 0;
        let updated = 0;

        const competitionCache = new Map<string, string>();
        const seasonCache = new Map<string, string>();
        const clubCache = new Map<string, string>();
        const autoRatedCohortKeys = new Map<
          string,
          { seasonId: string; group: CohortGroup }
        >();
        const autoRatedStatIds = new Set<string>();

        for (const row of validRows) {
          let competitionId: string | null = null;
          if (row.leagueName) {
            competitionId = await this.resolveOrCreateCompetition(
              tx,
              competitionCache,
              row.leagueName,
              row.nationality,
              row.dataSource,
              row.isSynthetic,
            );
          }

          let clubId: string | null = null;
          if (row.clubName) {
            clubId = await this.resolveOrCreateClub(
              tx,
              clubCache,
              row.clubName,
              row.nationality,
              competitionId,
              row.dataSource,
              row.isSynthetic,
            );
          }

          const estimatedDob = estimateDateOfBirth(row.age);
          const dataConfidence = computeDataConfidence(row.minutesPlayed);

          // Deduplicate strictly against Global SaaS Catalog records (`workspaceId: null`)
          // so workspace-private players are never read, matched, or overwritten.
          const existingGlobal = await tx.player.findFirst({
            where: clubId
              ? {
                  workspaceId: null,
                  fullName: { equals: row.fullName, mode: 'insensitive' },
                  OR: [
                    { currentClubId: clubId },
                    {
                      currentClub: {
                        name: {
                          equals: row.clubName ?? '',
                          mode: 'insensitive',
                        },
                      },
                    },
                  ],
                }
              : {
                  workspaceId: null,
                  fullName: { equals: row.fullName, mode: 'insensitive' },
                  currentClubId: null,
                },
            select: {
              id: true,
              dateOfBirth: true,
              preferredFoot: true,
              marketValueEur: true,
            },
          });

          let playerId: string;
          if (existingGlobal) {
            const saved = await tx.player.update({
              where: { id: existingGlobal.id },
              data: {
                workspaceId: null,
                nationality: row.nationality,
                primaryPosition: row.primaryPosition,
                currentClubId: clubId,
                ...(estimatedDob ? { dateOfBirth: estimatedDob } : {}),
                ...(row.preferredFoot !== null
                  ? { preferredFoot: row.preferredFoot }
                  : {}),
                ...(row.marketValueEur !== null
                  ? { marketValueEur: row.marketValueEur }
                  : {}),
                ...(row.contractExpiresAt !== undefined
                  ? { contractExpiresAt: row.contractExpiresAt }
                  : {}),
                dataSource: row.dataSource,
                isSynthetic: row.isSynthetic,
                dataConfidence,
                dataUpdatedAt: new Date(),
              },
              select: { id: true },
            });
            playerId = saved.id;
            updated += 1;
          } else {
            const saved = await tx.player.create({
              data: {
                workspaceId: null,
                fullName: row.fullName,
                dateOfBirth: estimatedDob,
                nationality: row.nationality,
                primaryPosition: row.primaryPosition,
                secondaryPositions: [],
                preferredFoot: row.preferredFoot,
                currentClubId: clubId,
                marketValueEur: row.marketValueEur,
                contractExpiresAt: row.contractExpiresAt ?? null,
                dataSource: row.dataSource,
                isSynthetic: row.isSynthetic,
                dataConfidence,
                dataUpdatedAt: new Date(),
              },
              select: { id: true },
            });
            playerId = saved.id;
            created += 1;
          }

          if (row.hasStatFields) {
            const effectiveCompetitionId =
              competitionId ??
              (await this.resolveOrCreateCompetition(
                tx,
                competitionCache,
                'Independent / Global',
                row.nationality,
                row.dataSource,
                row.isSynthetic,
              ));
            const effectiveClubId =
              clubId ??
              (await this.resolveOrCreateClub(
                tx,
                clubCache,
                'Unattached',
                row.nationality,
                effectiveCompetitionId,
                row.dataSource,
                row.isSynthetic,
              ));

            const seasonId = await this.resolveSeason(
              tx,
              seasonCache,
              row.seasonLabel,
            );

            const per90Metrics: Per90MetricsRecord = {
              goalsPer90: row.goalsPer90 ?? 0,
              assistsPer90: row.assistsPer90 ?? 0,
              xgPer90: row.xgPer90 ?? 0,
              xaPer90: row.xaPer90 ?? 0,
              progressivePassesPer90: row.progressivePassesPer90 ?? 0,
              progressiveCarriesPer90: 0,
              pressuresPer90: 0,
              interceptionsPer90: row.interceptionsPer90 ?? 0,
              tacklesWonPer90: row.tacklesWonPer90 ?? 0,
              aerialWinPct: 0,
            };

            const nineties = row.minutesPlayed / 90;
            const toIntTotal = (per90: number) =>
              nineties > 0 ? Math.round(per90 * nineties) : 0;
            const toFloatTotal = (per90: number) =>
              nineties > 0 ? round2(per90 * nineties) : 0;

            const group = toCohortGroup(row.primaryPosition);
            const statRecord = await tx.playerSeasonStat.upsert({
              where: {
                playerId_seasonId_clubId_competitionId: {
                  playerId,
                  seasonId,
                  clubId: effectiveClubId,
                  competitionId: effectiveCompetitionId,
                },
              },
              update: {
                minutesPlayed: row.minutesPlayed,
                goals: toIntTotal(per90Metrics.goalsPer90),
                assists: toIntTotal(per90Metrics.assistsPer90),
                expectedGoals: toFloatTotal(per90Metrics.xgPer90),
                expectedAssists: toFloatTotal(per90Metrics.xaPer90),
                progressivePasses: toIntTotal(
                  per90Metrics.progressivePassesPer90,
                ),
                tacklesWon: toIntTotal(per90Metrics.tacklesWonPer90),
                interceptions: toIntTotal(per90Metrics.interceptionsPer90),
                per90Metrics: per90Metrics as unknown as Prisma.InputJsonValue,
                ...(row.scoutIqRating !== undefined
                  ? { scoutIqRating: row.scoutIqRating }
                  : {}),
                sampleSizeSufficient: row.minutesPlayed >= SAMPLE_MIN_MINUTES,
                dataSource: row.dataSource,
                dataConfidence,
                isSynthetic: row.isSynthetic,
              },
              create: {
                playerId,
                seasonId,
                clubId: effectiveClubId,
                competitionId: effectiveCompetitionId,
                minutesPlayed: row.minutesPlayed,
                goals: toIntTotal(per90Metrics.goalsPer90),
                assists: toIntTotal(per90Metrics.assistsPer90),
                expectedGoals: toFloatTotal(per90Metrics.xgPer90),
                expectedAssists: toFloatTotal(per90Metrics.xaPer90),
                progressivePasses: toIntTotal(
                  per90Metrics.progressivePassesPer90,
                ),
                tacklesWon: toIntTotal(per90Metrics.tacklesWonPer90),
                interceptions: toIntTotal(per90Metrics.interceptionsPer90),
                per90Metrics: per90Metrics as unknown as Prisma.InputJsonValue,
                scoutIqRating: row.scoutIqRating ?? 70,
                sampleSizeSufficient: row.minutesPlayed >= SAMPLE_MIN_MINUTES,
                dataSource: row.dataSource,
                dataConfidence,
                isSynthetic: row.isSynthetic,
              },
              select: { id: true },
            });

            if (row.scoutIqRating === undefined) {
              autoRatedStatIds.add(statRecord.id);
            }
            autoRatedCohortKeys.set(`${seasonId}:${group}`, {
              seasonId,
              group,
            });
          }
        }

        for (const { seasonId, group } of autoRatedCohortKeys.values()) {
          await this.recalculateGlobalCohortPercentiles(
            tx,
            seasonId,
            group,
            autoRatedStatIds,
          );
        }

        return { created, updated };
      },
      { timeout: 30_000 },
    );

    return {
      totalRows: parsed.rows.length,
      created: counts.created,
      updated: counts.updated,
      skipped: errors.length,
      errors,
    };
  }

  private async resolveOrCreateCompetition(
    tx: Prisma.TransactionClient,
    cache: Map<string, string>,
    name: string,
    country: string,
    dataSource: string,
    isSynthetic: boolean,
  ): Promise<string> {
    const key = name.toLowerCase();
    const cached = cache.get(key);
    if (cached) return cached;

    const existing = await tx.competition.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
      select: { id: true },
    });
    if (existing) {
      cache.set(key, existing.id);
      return existing.id;
    }

    const created = await tx.competition.create({
      data: { name, country, dataSource, isSynthetic },
      select: { id: true },
    });
    cache.set(key, created.id);
    return created.id;
  }

  private async resolveOrCreateClub(
    tx: Prisma.TransactionClient,
    cache: Map<string, string>,
    name: string,
    country: string,
    competitionId: string | null,
    dataSource: string,
    isSynthetic: boolean,
  ): Promise<string> {
    const key = name.toLowerCase();
    const cached = cache.get(key);
    if (cached) return cached;

    const existing = await tx.club.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
      select: { id: true, competitionId: true },
    });
    if (existing) {
      if (competitionId && !existing.competitionId) {
        await tx.club.update({
          where: { id: existing.id },
          data: { competitionId },
        });
      }
      cache.set(key, existing.id);
      return existing.id;
    }

    const created = await tx.club.create({
      data: { name, country, competitionId, dataSource, isSynthetic },
      select: { id: true },
    });
    cache.set(key, created.id);
    return created.id;
  }

  private async resolveSeason(
    tx: Prisma.TransactionClient,
    cache: Map<string, string>,
    seasonLabel: string,
  ): Promise<string> {
    const cached = cache.get(seasonLabel);
    if (cached) return cached;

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
    cache.set(seasonLabel, season.id);
    return season.id;
  }

  private async recalculateGlobalCohortPercentiles(
    tx: Prisma.TransactionClient,
    seasonId: string,
    group: CohortGroup,
    autoRatedStatIds: Set<string>,
  ): Promise<void> {
    const positions = cohortPositions(group);
    const cohortRows = await tx.playerSeasonStat.findMany({
      where: {
        seasonId,
        player: {
          workspaceId: null,
          primaryPosition: { in: positions },
        },
      },
      select: {
        id: true,
        per90Metrics: true,
        sampleSizeSufficient: true,
        scoutIqRating: true,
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
        sampleSizeSufficient: row.sampleSizeSufficient,
        existingRating: row.scoutIqRating,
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
      if (!autoRatedStatIds.has(row.id)) {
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

      const scoutIqRating =
        group === 'GK'
          ? round2(
              Math.max(
                60,
                Math.min(
                  90,
                  66 +
                    numericPercentiles.progressivePassesPer90 * 0.25 +
                    (row.sampleSizeSufficient ? 0 : -6),
                ),
              ),
            )
          : computeScoutIqRating(
              group,
              numericPercentiles,
              row.sampleSizeSufficient,
            );

      await tx.playerSeasonStat.update({
        where: { id: row.id },
        data: {
          percentiles: {
            peerGroup: group,
            ...numericPercentiles,
          } as unknown as Prisma.InputJsonValue,
          scoutIqRating,
        },
      });
    }
  }
}
