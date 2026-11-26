import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaPg } from '@prisma/adapter-pg';
import { type Prisma, PrismaClient } from '@prisma/client';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error(
    'DATABASE_URL environment variable is missing. Run with --env-file=.env',
  );
}

const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const DEFAULT_DATA_SOURCE = 'CSV_INGESTION_PIPELINE';
const SAMPLE_MIN_MINUTES_SUFFICIENT = 450;

type PeerGroup = 'GK' | 'CB' | 'FB' | 'DM_CM' | 'AM_W' | 'ST';

interface CsvPlayerRow {
  fullName: string;
  age: number;
  nationality: string;
  primaryPosition: string;
  clubName: string;
  leagueName: string;
  seasonLabel: string;
  minutesPlayed: number;
  goals: number;
  assists: number;
  xg: number;
  xa: number;
  progressivePasses: number;
  tacklesWon: number;
  interceptions: number;
  isSynthetic: boolean;
}

interface Per90MetricsRecord {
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

/** تحليل سطر CSV مع دعم علامات الاقتباس والحروف الخاصة (UTF-8 BOM) */
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function loadCsv(filePath: string): CsvPlayerRow[] {
  const raw = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]);
  const rows: CsvPlayerRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const map: Record<string, string> = {};
    headers.forEach((h, idx) => {
      map[h] = cols[idx] ?? '';
    });

    if (!map.fullName || !map.clubName) continue;

    rows.push({
      fullName: map.fullName.trim(),
      age: Number.parseInt(map.age, 10) || 23,
      nationality: (map.nationality || 'INT').trim(),
      primaryPosition: (map.primaryPosition || 'CM').trim().toUpperCase(),
      clubName: map.clubName.trim(),
      leagueName: (map.leagueName || 'Target League').trim(),
      seasonLabel: (map.season || '2026-2027').trim(),
      minutesPlayed: Number.parseInt(map.minutesPlayed, 10) || 0,
      goals: Number.parseInt(map.goals, 10) || 0,
      assists: Number.parseInt(map.assists, 10) || 0,
      xg: Number.parseFloat(map.xg) || 0,
      xa: Number.parseFloat(map.xa) || 0,
      progressivePasses: Number.parseInt(map.progressivePasses, 10) || 0,
      tacklesWon: Number.parseInt(map.tacklesWon, 10) || 0,
      interceptions: Number.parseInt(map.interceptions, 10) || 0,
      isSynthetic: map.isSynthetic?.toLowerCase() === 'true',
    });
  }

  return rows;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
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

function estimateDateOfBirth(age: number): Date {
  const currentYear = new Date().getUTCFullYear();
  return new Date(Date.UTC(currentYear - age, 0, 1));
}

function toPeerGroup(position: string): PeerGroup {
  const pos = position.trim().toUpperCase();
  if (pos === 'GK') return 'GK';
  if (pos === 'CB') return 'CB';
  if (pos === 'LB' || pos === 'RB' || pos === 'LWB' || pos === 'RWB') return 'FB';
  if (pos === 'CDM' || pos === 'CM') return 'DM_CM';
  if (pos === 'CAM' || pos === 'RW' || pos === 'LW' || pos === 'RM' || pos === 'LM') {
    return 'AM_W';
  }
  return 'ST';
}

function computeDataConfidence(minutesPlayed: number): number {
  if (minutesPlayed <= 0) return 0.25;
  const normalized = Math.min(minutesPlayed, 1800) / 1800;
  return round2(Math.min(0.98, Math.max(0.35, 0.35 + normalized * 0.63)));
}

/** حساب الرتبة المئوية (Percentile 1-99) لقيمة ضمن مصفوفة */
function computePercentile(value: number, peerValues: number[]): number {
  if (peerValues.length <= 1) return 50;
  let below = 0;
  let equal = 0;
  for (const v of peerValues) {
    if (v < value) below++;
    else if (v === value) equal++;
  }
  const raw = ((below + 0.5 * (equal - 1)) / (peerValues.length - 1)) * 100;
  return Math.max(1, Math.min(99, Math.round(raw)));
}

function computeScoutIqRating(
  group: PeerGroup,
  percentiles: Record<keyof Per90MetricsRecord, number>,
  sampleSizeSufficient: boolean,
): number {
  let roleComposite = 50;

  if (group === 'GK') {
    roleComposite =
      percentiles.progressivePassesPer90 * 0.6 +
      percentiles.interceptionsPer90 * 0.4;
  } else if (group === 'CB') {
    roleComposite =
      percentiles.interceptionsPer90 * 0.35 +
      percentiles.tacklesWonPer90 * 0.35 +
      percentiles.progressivePassesPer90 * 0.3;
  } else if (group === 'FB') {
    roleComposite =
      percentiles.xaPer90 * 0.35 +
      percentiles.tacklesWonPer90 * 0.35 +
      percentiles.progressivePassesPer90 * 0.3;
  } else if (group === 'DM_CM') {
    roleComposite =
      percentiles.progressivePassesPer90 * 0.4 +
      percentiles.interceptionsPer90 * 0.3 +
      percentiles.tacklesWonPer90 * 0.3;
  } else if (group === 'AM_W') {
    roleComposite =
      percentiles.xaPer90 * 0.35 +
      percentiles.xgPer90 * 0.35 +
      percentiles.progressivePassesPer90 * 0.3;
  } else {
    roleComposite =
      percentiles.xgPer90 * 0.4 +
      percentiles.goalsPer90 * 0.35 +
      percentiles.xaPer90 * 0.25;
  }

  const samplePenalty = sampleSizeSufficient ? 0 : -6.5;
  return round2(
    Math.max(58, Math.min(94, 62 + roleComposite * 0.3 + samplePenalty)),
  );
}

async function main() {
  const csvPath =
    process.argv[2] ||
    path.resolve(__dirname, '../../../scripts/ingestion/scoutiq_players.csv');

  if (!fs.existsSync(csvPath)) {
    throw new Error(`CSV file not found at: ${csvPath}`);
  }

  console.log(`Reading CSV from: ${csvPath}`);
  const rows = loadCsv(csvPath);
  if (rows.length === 0) {
    console.log('No valid player rows found in CSV.');
    return;
  }

  // 1. حساب المؤشرات المشتقة Per-90 مسبقاً لاستخراج Percentiles بدقة
  const enriched = rows.map((r) => {
    const nineties = r.minutesPlayed / 90;
    const safePer90 = (val: number) => (nineties > 0 ? round2(val / nineties) : 0);

    const per90Metrics: Per90MetricsRecord = {
      goalsPer90: safePer90(r.goals),
      assistsPer90: safePer90(r.assists),
      xgPer90: safePer90(r.xg),
      xaPer90: safePer90(r.xa),
      progressivePassesPer90: safePer90(r.progressivePasses),
      progressiveCarriesPer90: 0,
      pressuresPer90: 0,
      interceptionsPer90: safePer90(r.interceptions),
      tacklesWonPer90: safePer90(r.tacklesWon),
      aerialWinPct: 0,
    };

    return {
      ...r,
      peerGroup: toPeerGroup(r.primaryPosition),
      per90Metrics,
    };
  });

  // مصفوفات القيم لحساب الرتب المئوية عبر العينة المستوردة
  const peerMetricPools = new Map<PeerGroup, Record<keyof Per90MetricsRecord, number[]>>();
  for (const item of enriched) {
    let poolRecord = peerMetricPools.get(item.peerGroup);
    if (!poolRecord) {
      poolRecord = {
        goalsPer90: [],
        assistsPer90: [],
        xgPer90: [],
        xaPer90: [],
        progressivePassesPer90: [],
        progressiveCarriesPer90: [],
        pressuresPer90: [],
        interceptionsPer90: [],
        tacklesWonPer90: [],
        aerialWinPct: [],
      };
      peerMetricPools.set(item.peerGroup, poolRecord);
    }
    poolRecord.goalsPer90.push(item.per90Metrics.goalsPer90);
    poolRecord.assistsPer90.push(item.per90Metrics.assistsPer90);
    poolRecord.xgPer90.push(item.per90Metrics.xgPer90);
    poolRecord.xaPer90.push(item.per90Metrics.xaPer90);
    poolRecord.progressivePassesPer90.push(item.per90Metrics.progressivePassesPer90);
    poolRecord.progressiveCarriesPer90.push(item.per90Metrics.progressiveCarriesPer90);
    poolRecord.pressuresPer90.push(item.per90Metrics.pressuresPer90);
    poolRecord.interceptionsPer90.push(item.per90Metrics.interceptionsPer90);
    poolRecord.tacklesWonPer90.push(item.per90Metrics.tacklesWonPer90);
    poolRecord.aerialWinPct.push(item.per90Metrics.aerialWinPct);
  }

  // 2. تخزين المسابقات والمواسم والأندية مؤقتاً لتفادي الاستعلامات المتكررة
  const competitionCache = new Map<string, string>();
  const seasonCache = new Map<string, string>();
  const clubCache = new Map<string, string>();
  let importedCount = 0;

  for (const item of enriched) {
    const dataSource = item.isSynthetic ? 'SYNTHETIC_CSV_IMPORT' : DEFAULT_DATA_SOURCE;

    // 2.1 Resolve Competition
    const compKey = item.leagueName.toLowerCase();
    let competitionId = competitionCache.get(compKey);
    if (!competitionId) {
      let comp = await prisma.competition.findFirst({
        where: { name: { equals: item.leagueName, mode: 'insensitive' } },
        select: { id: true },
      });
      if (!comp) {
        comp = await prisma.competition.create({
          data: {
            name: item.leagueName,
            country: item.nationality,
            dataSource,
            isSynthetic: item.isSynthetic,
          },
          select: { id: true },
        });
      }
      competitionId = comp.id;
      competitionCache.set(compKey, competitionId);
    }

    // 2.2 Resolve Season
    let seasonId = seasonCache.get(item.seasonLabel);
    if (!seasonId) {
      const { startYear, endYear } = parseSeasonYears(item.seasonLabel);
      const season = await prisma.season.upsert({
        where: { label: item.seasonLabel },
        update: {},
        create: {
          label: item.seasonLabel,
          startYear,
          endYear,
          isCurrent: false,
        },
        select: { id: true },
      });
      seasonId = season.id;
      seasonCache.set(item.seasonLabel, seasonId);
    }

    // 2.3 Resolve Club
    const clubKey = item.clubName.toLowerCase();
    let clubId = clubCache.get(clubKey);
    if (!clubId) {
      let club = await prisma.club.findFirst({
        where: { name: { equals: item.clubName, mode: 'insensitive' } },
        select: { id: true, competitionId: true },
      });
      if (!club) {
        club = await prisma.club.create({
          data: {
            name: item.clubName,
            country: item.nationality,
            competitionId,
            dataSource,
            isSynthetic: item.isSynthetic,
          },
          select: { id: true, competitionId: true },
        });
      } else if (!club.competitionId) {
        await prisma.club.update({
          where: { id: club.id },
          data: { competitionId },
        });
      }
      clubId = club.id;
      clubCache.set(clubKey, clubId);
    }

    // 3. إنشاء أو تحديث ملف اللاعب العالمي (Global Player)
    const sampleSizeSufficient = item.minutesPlayed >= SAMPLE_MIN_MINUTES_SUFFICIENT;
    const dataConfidence = computeDataConfidence(item.minutesPlayed);
    const estimatedDob = estimateDateOfBirth(item.age);

    const existingPlayer = await prisma.player.findFirst({
      where: {
        fullName: { equals: item.fullName, mode: 'insensitive' },
        nationality: { equals: item.nationality, mode: 'insensitive' },
      },
      select: { id: true, dateOfBirth: true },
    });

    let playerId: string;
    if (!existingPlayer) {
      const createdPlayer = await prisma.player.create({
        data: {
          fullName: item.fullName,
          dateOfBirth: estimatedDob,
          nationality: item.nationality,
          primaryPosition: item.primaryPosition,
          secondaryPositions: [],
          currentClubId: clubId,
          dataSource,
          isSynthetic: item.isSynthetic,
          dataConfidence,
          dataUpdatedAt: new Date(),
        },
        select: { id: true },
      });
      playerId = createdPlayer.id;
    } else {
      await prisma.player.update({
        where: { id: existingPlayer.id },
        data: {
          dateOfBirth: existingPlayer.dateOfBirth ?? estimatedDob,
          primaryPosition: item.primaryPosition,
          currentClubId: clubId,
          dataConfidence,
          dataUpdatedAt: new Date(),
        },
      });
      playerId = existingPlayer.id;
    }

    // 4. حساب الرتب المئوية (Percentiles) وإدراج/تحديث إحصائيات الموسم
    const poolRecord = peerMetricPools.get(item.peerGroup)!;
    const numericPercentiles: Record<keyof Per90MetricsRecord, number> = {
      goalsPer90: computePercentile(item.per90Metrics.goalsPer90, poolRecord.goalsPer90),
      assistsPer90: computePercentile(item.per90Metrics.assistsPer90, poolRecord.assistsPer90),
      xgPer90: computePercentile(item.per90Metrics.xgPer90, poolRecord.xgPer90),
      xaPer90: computePercentile(item.per90Metrics.xaPer90, poolRecord.xaPer90),
      progressivePassesPer90: computePercentile(
        item.per90Metrics.progressivePassesPer90,
        poolRecord.progressivePassesPer90,
      ),
      progressiveCarriesPer90: 50,
      pressuresPer90: 50,
      interceptionsPer90: computePercentile(
        item.per90Metrics.interceptionsPer90,
        poolRecord.interceptionsPer90,
      ),
      tacklesWonPer90: computePercentile(
        item.per90Metrics.tacklesWonPer90,
        poolRecord.tacklesWonPer90,
      ),
      aerialWinPct: 50,
    };

    const scoutIqRating = computeScoutIqRating(
      item.peerGroup,
      numericPercentiles,
      sampleSizeSufficient,
    );

    const statPayload = {
      minutesPlayed: item.minutesPlayed,
      goals: item.goals,
      assists: item.assists,
      expectedGoals: item.xg,
      expectedAssists: item.xa,
      progressivePasses: item.progressivePasses,
      tacklesWon: item.tacklesWon,
      interceptions: item.interceptions,
      per90Metrics: item.per90Metrics as unknown as Prisma.InputJsonValue,
      percentiles: {
        peerGroup: item.peerGroup,
        ...numericPercentiles,
      } as unknown as Prisma.InputJsonValue,
      scoutIqRating,
      sampleSizeSufficient,
      dataSource,
      dataConfidence,
      isSynthetic: item.isSynthetic,
    };

    await prisma.playerSeasonStat.upsert({
      where: {
        playerId_seasonId_clubId_competitionId: {
          playerId,
          seasonId,
          clubId,
          competitionId,
        },
      },
      update: statPayload,
      create: {
        playerId,
        seasonId,
        clubId,
        competitionId,
        ...statPayload,
      },
    });

    importedCount++;
  }

  console.log(
    `Success! Imported/updated ${importedCount} global players across ${clubCache.size} clubs and ${competitionCache.size} competitions.`,
  );
}

main()
  .catch((err) => {
    console.error('CSV Import failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
