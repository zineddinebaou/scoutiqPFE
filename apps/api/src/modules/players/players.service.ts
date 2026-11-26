import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { WorkspaceMemberContext } from '../../common/types/auth.types.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SubscriptionEnforcementService } from '../billing/subscription-enforcement.service.js';
import type { QueryPlayersDto } from './dto/query-players.dto.js';
import { buildPlayerDossierPdf } from './pdf-dossier.builder.js';

const LOW_SAMPLE_MINUTES_THRESHOLD = 900;
const DISCOVERY_MIN_MINUTES = 270;
const DISCOVERY_COHORT_LIMIT = 4;

export interface DiscoveryHighlightMetric {
  key:
    | 'scoutIqRating'
    | 'progressivePassesPer90'
    | 'xgPlusXaPer90'
    | 'tacklesPlusInterceptionsPer90';
  value: number;
  per90: number | null;
}

export interface DiscoveryPlayerItem {
  id: string;
  fullName: string;
  age: number | null;
  nationality: string;
  primaryPosition: string;
  clubName: string | null;
  minutesPlayed: number;
  scoutIqRating: number | null;
  isSynthetic: boolean;
  highlightMetric: DiscoveryHighlightMetric;
}

export interface DiscoveryCohortsResponse {
  minMinutesThreshold: number;
  u21Talents: DiscoveryPlayerItem[];
  progressivePassers: DiscoveryPlayerItem[];
  clinicalAttackers: DiscoveryPlayerItem[];
  ballWinners: DiscoveryPlayerItem[];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function computeAge(dateOfBirth: Date | null): number | null {
  if (!dateOfBirth) {
    return null;
  }
  const now = new Date();
  let age = now.getUTCFullYear() - dateOfBirth.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - dateOfBirth.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getUTCDate() < dateOfBirth.getUTCDate())
  ) {
    age -= 1;
  }
  return age;
}

const PLAYER_INCLUDE = {
  currentClub: {
    include: {
      competition: true,
    },
  },
  seasonStats: {
    include: {
      season: true,
      club: true,
      competition: true,
    },
    orderBy: [{ season: { startYear: 'desc' } }, { updatedAt: 'desc' }],
  },
} satisfies Prisma.PlayerInclude;

type PlayerWithRelations = Prisma.PlayerGetPayload<{
  include: typeof PLAYER_INCLUDE;
}>;

@Injectable()
export class PlayersService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional()
    private readonly subscriptionEnforcement?: SubscriptionEnforcementService,
  ) {}

  async findAll(query: QueryPlayersDto) {
    const where = this.buildWhereClause(query);
    const { page, limit, sortBy, sortOrder } = query;
    const skip = (page - 1) * limit;

    if (sortBy === 'minutesPlayed' || sortBy === 'scoutIqRating') {
      const matched = await this.prisma.player.findMany({
        where,
        include: PLAYER_INCLUDE,
      });

      const sorted = [...matched].sort((a, b) => {
        const aStat = a.seasonStats[0];
        const bStat = b.seasonStats[0];
        const aVal =
          sortBy === 'minutesPlayed'
            ? (aStat?.minutesPlayed ?? null)
            : (aStat?.scoutIqRating ?? null);
        const bVal =
          sortBy === 'minutesPlayed'
            ? (bStat?.minutesPlayed ?? null)
            : (bStat?.scoutIqRating ?? null);

        if (aVal === null && bVal === null) {
          return a.fullName.localeCompare(b.fullName);
        }
        if (aVal === null) return 1;
        if (bVal === null) return -1;

        const diff = sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
        return diff !== 0 ? diff : a.fullName.localeCompare(b.fullName);
      });

      const total = sorted.length;
      const paged = sorted.slice(skip, skip + limit);

      return {
        data: paged.map((player) => this.serializeListItem(player)),
        meta: {
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      };
    }

    const orderBy = this.buildSqlOrderBy(sortBy, sortOrder);

    const [total, players] = await Promise.all([
      this.prisma.player.count({ where }),
      this.prisma.player.findMany({
        where,
        include: PLAYER_INCLUDE,
        orderBy,
        skip,
        take: limit,
      }),
    ]);

    return {
      data: players.map((player) => this.serializeListItem(player)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findOne(id: string) {
    const player = await this.prisma.player.findUnique({
      where: { id },
      include: PLAYER_INCLUDE,
    });

    if (!player) {
      throw new NotFoundException(`Player with id "${id}" not found.`);
    }

    return this.serializeFullProfile(player);
  }

  async comparePlayers(ids: string[]) {
    const players = await this.prisma.player.findMany({
      where: { id: { in: ids } },
      include: PLAYER_INCLUDE,
    });

    const byId = new Map(players.map((p) => [p.id, p]));
    const missingIds = ids.filter((id) => !byId.has(id));
    if (missingIds.length > 0) {
      throw new NotFoundException(
        `Player(s) not found for comparison: ${missingIds.join(', ')}`,
      );
    }

    const ordered = ids.map((id) => this.serializeFullProfile(byId.get(id)!));
    const hasLowSamplePlayer = ordered.some((p) => {
      const minutes = p.latestStat?.minutesPlayed;
      return minutes === null || minutes === undefined || minutes < LOW_SAMPLE_MINUTES_THRESHOLD;
    });

    return {
      players: ordered,
      comparisonContext: {
        count: ordered.length,
        minMinutesThreshold: LOW_SAMPLE_MINUTES_THRESHOLD,
        hasLowSamplePlayer,
        positionsRepresented: [
          ...new Set(ordered.map((p) => p.primaryPosition)),
        ],
      },
    };
  }

  async getDiscoveryCohorts(): Promise<DiscoveryCohortsResponse> {
    const players = await this.prisma.player.findMany({
      where: {
        seasonStats: {
          some: { minutesPlayed: { gte: DISCOVERY_MIN_MINUTES } },
        },
      },
      include: PLAYER_INCLUDE,
    });

    const eligible = players
      .map((player) => {
        const latestStat = player.seasonStats[0];
        const minutesPlayed = latestStat?.minutesPlayed ?? null;
        if (
          !latestStat ||
          minutesPlayed === null ||
          minutesPlayed < DISCOVERY_MIN_MINUTES
        ) {
          return null;
        }
        return {
          player,
          latestStat,
          minutesPlayed,
          age: computeAge(player.dateOfBirth),
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

    type EligibleEntry = (typeof eligible)[number];

    const toDiscoveryItem = (
      entry: EligibleEntry,
      highlightMetric: DiscoveryHighlightMetric,
    ): DiscoveryPlayerItem => ({
      id: entry.player.id,
      fullName: entry.player.fullName,
      age: entry.age,
      nationality: entry.player.nationality,
      primaryPosition: entry.player.primaryPosition,
      clubName: entry.player.currentClub?.name ?? null,
      minutesPlayed: entry.minutesPlayed,
      scoutIqRating: entry.latestStat.scoutIqRating,
      isSynthetic: entry.player.isSynthetic,
      highlightMetric,
    });

    const buildTopCohort = (
      scorer: (
        entry: EligibleEntry,
      ) => { sortScore: number; metric: DiscoveryHighlightMetric } | null,
    ): DiscoveryPlayerItem[] => {
      const scored = eligible
        .map((entry) => {
          const result = scorer(entry);
          return result ? { entry, ...result } : null;
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
        .sort((a, b) => {
          const diff = b.sortScore - a.sortScore;
          if (diff !== 0) return diff;
          const minDiff = b.entry.minutesPlayed - a.entry.minutesPlayed;
          if (minDiff !== 0) return minDiff;
          return a.entry.player.fullName.localeCompare(b.entry.player.fullName);
        })
        .slice(0, DISCOVERY_COHORT_LIMIT);

      return scored.map((item) => toDiscoveryItem(item.entry, item.metric));
    };

    const u21Talents = buildTopCohort((entry) => {
      const rating = entry.latestStat.scoutIqRating;
      if (entry.age === null || entry.age > 21 || rating === null) {
        return null;
      }
      return {
        sortScore: rating,
        metric: {
          key: 'scoutIqRating',
          value: round2(rating),
          per90: null,
        },
      };
    });

    const progressivePassers = buildTopCohort((entry) => {
      const rawProg = entry.latestStat.progressivePasses;
      if (rawProg === null) return null;
      const nineties = entry.minutesPlayed / 90;
      const ratePer90 = round2(rawProg / nineties);
      return {
        sortScore: ratePer90,
        metric: {
          key: 'progressivePassesPer90',
          value: rawProg,
          per90: ratePer90,
        },
      };
    });

    const clinicalAttackers = buildTopCohort((entry) => {
      const { expectedGoals, expectedAssists } = entry.latestStat;
      if (expectedGoals === null || expectedAssists === null) return null;
      const rawTotal = round2(expectedGoals + expectedAssists);
      const nineties = entry.minutesPlayed / 90;
      const ratePer90 = round2(rawTotal / nineties);
      return {
        sortScore: ratePer90,
        metric: {
          key: 'xgPlusXaPer90',
          value: rawTotal,
          per90: ratePer90,
        },
      };
    });

    const ballWinners = buildTopCohort((entry) => {
      const { tacklesWon, interceptions } = entry.latestStat;
      if (tacklesWon === null || interceptions === null) return null;
      const rawTotal = tacklesWon + interceptions;
      const nineties = entry.minutesPlayed / 90;
      const ratePer90 = round2(rawTotal / nineties);
      return {
        sortScore: ratePer90,
        metric: {
          key: 'tacklesPlusInterceptionsPer90',
          value: rawTotal,
          per90: ratePer90,
        },
      };
    });

    return {
      minMinutesThreshold: DISCOVERY_MIN_MINUTES,
      u21Talents,
      progressivePassers,
      clinicalAttackers,
      ballWinners,
    };
  }

  async exportPlayerPdfDossier(
    playerId: string,
    workspaceMember: WorkspaceMemberContext,
    actorUserId?: string,
  ): Promise<{ buffer: Buffer; filename: string }> {
    const player = await this.prisma.player.findUnique({
      where: { id: playerId },
      include: PLAYER_INCLUDE,
    });

    if (!player) {
      throw new NotFoundException(`Player with id "${playerId}" not found.`);
    }

    await this.subscriptionEnforcement?.assertAndRecordExportUsage(
      workspaceMember.workspaceId,
      {
        actorUserId,
        entityTitle: player.fullName,
        entityLink: `/players/${player.id}`,
      },
    );

    const workspaceReports = await this.prisma.scoutingReport.findMany({
      where: {
        workspaceId: workspaceMember.workspaceId,
        playerId: player.id,
      },
      include: {
        author: {
          select: { id: true, fullName: true },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    const latestStat = player.seasonStats[0] ?? null;

    const buffer = await buildPlayerDossierPdf({
      workspaceName: workspaceMember.workspace.name,
      exportedAt: new Date(),
      player: {
        id: player.id,
        fullName: player.fullName,
        age: computeAge(player.dateOfBirth),
        nationality: player.nationality,
        clubName: player.currentClub?.name ?? null,
        primaryPosition: player.primaryPosition,
        secondaryPositions: player.secondaryPositions,
        preferredFoot: player.preferredFoot,
        marketValueEur: player.marketValueEur,
        dataSource: player.dataSource,
        isSynthetic: player.isSynthetic,
      },
      latestStat: latestStat
        ? {
            seasonLabel: latestStat.season.label,
            competitionName: latestStat.competition.name,
            appearances: latestStat.appearances,
            starts: latestStat.starts,
            minutesPlayed: latestStat.minutesPlayed,
            goals: latestStat.goals,
            assists: latestStat.assists,
            expectedGoals: latestStat.expectedGoals,
            expectedAssists: latestStat.expectedAssists,
            progressivePasses: latestStat.progressivePasses,
            tacklesWon: latestStat.tacklesWon,
            scoutIqRating: latestStat.scoutIqRating,
            per90Metrics: latestStat.per90Metrics as Record<
              string,
              number
            > | null,
            sampleSizeSufficient: latestStat.sampleSizeSufficient,
          }
        : null,
      reports: workspaceReports.map((report) => ({
        matchContext: report.matchContext,
        matchDate: report.matchDate,
        minutesObserved: report.minutesObserved,
        technicalRating: report.technicalRating,
        tacticalRating: report.tacticalRating,
        physicalRating: report.physicalRating,
        mentalRating: report.mentalRating,
        overallRating: report.overallRating,
        strengths: report.strengths,
        weaknesses: report.weaknesses,
        summary: report.summary,
        recommendation: report.recommendation,
        isApproved: report.isApproved,
        createdAt: report.createdAt,
        authorName: report.author.fullName,
      })),
    });

    return {
      buffer,
      filename: `scoutiq-dossier-${player.id}.pdf`,
    };
  }

  private buildWhereClause(query: QueryPlayersDto): Prisma.PlayerWhereInput {
    const andConditions: Prisma.PlayerWhereInput[] = [];

    if (query.search?.trim()) {
      const term = query.search.trim();
      andConditions.push({
        OR: [
          { fullName: { contains: term, mode: 'insensitive' } },
          { nationality: { contains: term, mode: 'insensitive' } },
          {
            currentClub: {
              name: { contains: term, mode: 'insensitive' },
            },
          },
        ],
      });
    }

    if (query.position?.trim()) {
      const pos = query.position.trim().toUpperCase();
      andConditions.push({
        OR: [
          { primaryPosition: { equals: pos, mode: 'insensitive' } },
          { secondaryPositions: { has: pos } },
        ],
      });
    }

    if (query.clubId?.trim()) {
      andConditions.push({ currentClubId: query.clubId.trim() });
    }

    if (query.competitionId?.trim()) {
      const competitionId = query.competitionId.trim();
      andConditions.push({
        OR: [
          { currentClub: { competitionId } },
          { seasonStats: { some: { competitionId } } },
        ],
      });
    }

    if (query.nationality?.trim()) {
      andConditions.push({
        nationality: { equals: query.nationality.trim(), mode: 'insensitive' },
      });
    }

    if (query.minAge !== undefined || query.maxAge !== undefined) {
      const now = new Date();
      const dobFilter: Prisma.DateTimeNullableFilter = {};
      if (query.minAge !== undefined) {
        dobFilter.lte = new Date(
          Date.UTC(
            now.getUTCFullYear() - query.minAge,
            now.getUTCMonth(),
            now.getUTCDate(),
          ),
        );
      }
      if (query.maxAge !== undefined) {
        dobFilter.gte = new Date(
          Date.UTC(
            now.getUTCFullYear() - query.maxAge - 1,
            now.getUTCMonth(),
            now.getUTCDate() + 1,
          ),
        );
      }
      andConditions.push({ dateOfBirth: dobFilter });
    }

    if (query.minMinutes !== undefined) {
      andConditions.push({
        seasonStats: {
          some: {
            minutesPlayed: { gte: query.minMinutes },
          },
        },
      });
    }

    return andConditions.length > 0 ? { AND: andConditions } : {};
  }

  private buildSqlOrderBy(
    sortBy: 'fullName' | 'age' | 'marketValueEur',
    sortOrder: 'asc' | 'desc',
  ): Prisma.PlayerOrderByWithRelationInput[] {
    if (sortBy === 'age') {
      // Older age corresponds to an earlier dateOfBirth
      const dobOrder = sortOrder === 'asc' ? 'desc' : 'asc';
      return [{ dateOfBirth: dobOrder }, { fullName: 'asc' }];
    }
    if (sortBy === 'marketValueEur') {
      return [{ marketValueEur: sortOrder }, { fullName: 'asc' }];
    }
    return [{ fullName: sortOrder }];
  }

  private serializeListItem(player: PlayerWithRelations) {
    const latestStat = player.seasonStats[0] ?? null;

    return {
      id: player.id,
      fullName: player.fullName,
      age: computeAge(player.dateOfBirth),
      dateOfBirth: player.dateOfBirth,
      nationality: player.nationality,
      primaryPosition: player.primaryPosition,
      secondaryPositions: player.secondaryPositions,
      heightCm: player.heightCm,
      preferredFoot: player.preferredFoot,
      marketValueEur: player.marketValueEur,
      contractExpiresAt: player.contractExpiresAt,
      currentClub: player.currentClub
        ? {
            id: player.currentClub.id,
            name: player.currentClub.name,
            shortName: player.currentClub.shortName,
            country: player.currentClub.country,
            competition: player.currentClub.competition
              ? {
                  id: player.currentClub.competition.id,
                  name: player.currentClub.competition.name,
                  shortName: player.currentClub.competition.shortName,
                }
              : null,
          }
        : null,
      latestStat: latestStat
        ? {
            id: latestStat.id,
            seasonLabel: latestStat.season.label,
            competitionName: latestStat.competition.name,
            appearances: latestStat.appearances,
            starts: latestStat.starts,
            minutesPlayed: latestStat.minutesPlayed,
            goals: latestStat.goals,
            assists: latestStat.assists,
            per90Metrics: latestStat.per90Metrics,
            percentiles: latestStat.percentiles,
            scoutIqRating: latestStat.scoutIqRating,
            sampleSizeSufficient: latestStat.sampleSizeSufficient,
            dataConfidence: latestStat.dataConfidence,
          }
        : null,
      dataTransparency: {
        dataSource: player.dataSource,
        sourceUrl: player.sourceUrl,
        isSynthetic: player.isSynthetic,
        dataConfidence: player.dataConfidence,
        dataUpdatedAt: player.dataUpdatedAt,
      },
    };
  }

  private serializeFullProfile(player: PlayerWithRelations) {
    const base = this.serializeListItem(player);
    return {
      ...base,
      imageUrl: player.imageUrl,
      seasonStats: player.seasonStats.map((stat) => ({
        id: stat.id,
        season: {
          id: stat.season.id,
          label: stat.season.label,
          isCurrent: stat.season.isCurrent,
        },
        club: {
          id: stat.club.id,
          name: stat.club.name,
          shortName: stat.club.shortName,
        },
        competition: {
          id: stat.competition.id,
          name: stat.competition.name,
          shortName: stat.competition.shortName,
        },
        rawStats: {
          appearances: stat.appearances,
          starts: stat.starts,
          minutesPlayed: stat.minutesPlayed,
          goals: stat.goals,
          assists: stat.assists,
          expectedGoals: stat.expectedGoals,
          expectedAssists: stat.expectedAssists,
          progressivePasses: stat.progressivePasses,
          progressiveCarries: stat.progressiveCarries,
          pressures: stat.pressures,
          interceptions: stat.interceptions,
          tacklesWon: stat.tacklesWon,
          aerialDuelsWon: stat.aerialDuelsWon,
          aerialDuelsTotal: stat.aerialDuelsTotal,
        },
        per90Metrics: stat.per90Metrics,
        percentiles: stat.percentiles,
        scoutIqRating: stat.scoutIqRating,
        sampleSizeSufficient: stat.sampleSizeSufficient,
        dataTransparency: {
          dataSource: stat.dataSource,
          isSynthetic: stat.isSynthetic,
          dataConfidence: stat.dataConfidence,
          updatedAt: stat.updatedAt,
        },
      })),
    };
  }
}
