var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SubscriptionEnforcementService } from '../billing/subscription-enforcement.service.js';
import { buildPlayerDossierPdf } from './pdf-dossier.builder.js';
const LOW_SAMPLE_MINUTES_THRESHOLD = 900;
const DISCOVERY_MIN_MINUTES = 270;
const DISCOVERY_COHORT_LIMIT = 4;
function round2(n) {
    return Math.round(n * 100) / 100;
}
function computeAge(dateOfBirth) {
    if (!dateOfBirth) {
        return null;
    }
    const now = new Date();
    let age = now.getUTCFullYear() - dateOfBirth.getUTCFullYear();
    const monthDiff = now.getUTCMonth() - dateOfBirth.getUTCMonth();
    if (monthDiff < 0 ||
        (monthDiff === 0 && now.getUTCDate() < dateOfBirth.getUTCDate())) {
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
};
let PlayersService = class PlayersService {
    prisma;
    subscriptionEnforcement;
    constructor(prisma, subscriptionEnforcement) {
        this.prisma = prisma;
        this.subscriptionEnforcement = subscriptionEnforcement;
    }
    async findAll(workspaceId, query) {
        const where = this.buildWhereClause(workspaceId, query);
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
                const aVal = sortBy === 'minutesPlayed'
                    ? (aStat?.minutesPlayed ?? null)
                    : (aStat?.scoutIqRating ?? null);
                const bVal = sortBy === 'minutesPlayed'
                    ? (bStat?.minutesPlayed ?? null)
                    : (bStat?.scoutIqRating ?? null);
                if (aVal === null && bVal === null) {
                    return a.fullName.localeCompare(b.fullName);
                }
                if (aVal === null)
                    return 1;
                if (bVal === null)
                    return -1;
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
    async createPrivatePlayer(workspaceId, dto) {
        await this.subscriptionEnforcement?.assertPrivatePlayerCapacity(workspaceId, 1);
        const country = dto.nationality.trim();
        const dataSource = dto.dataSource?.trim() || 'CLUB_PRIVATE_ENTRY';
        const isSynthetic = dto.isSynthetic ?? false;
        const now = new Date();
        const estimatedDob = dto.age !== undefined
            ? new Date(Date.UTC(now.getUTCFullYear() - dto.age, 0, 1))
            : null;
        const createdId = await this.prisma.$transaction(async (tx) => {
            let competitionId = null;
            if (dto.leagueName?.trim()) {
                const leagueName = dto.leagueName.trim();
                const existingComp = await tx.competition.findFirst({
                    where: { name: { equals: leagueName, mode: 'insensitive' } },
                    select: { id: true },
                });
                competitionId = existingComp
                    ? existingComp.id
                    : (await tx.competition.create({
                        data: {
                            name: leagueName,
                            country,
                            dataSource,
                            isSynthetic,
                        },
                        select: { id: true },
                    })).id;
            }
            let clubId = null;
            if (dto.clubName?.trim()) {
                const clubName = dto.clubName.trim();
                const existingClub = await tx.club.findFirst({
                    where: { name: { equals: clubName, mode: 'insensitive' } },
                    select: { id: true },
                });
                clubId = existingClub
                    ? existingClub.id
                    : (await tx.club.create({
                        data: {
                            name: clubName,
                            country,
                            competitionId,
                            dataSource,
                            isSynthetic,
                        },
                        select: { id: true },
                    })).id;
            }
            const player = await tx.player.create({
                data: {
                    workspaceId,
                    fullName: dto.fullName.trim(),
                    dateOfBirth: estimatedDob,
                    nationality: country,
                    primaryPosition: dto.primaryPosition.trim().toUpperCase(),
                    secondaryPositions: (dto.secondaryPositions ?? []).map((p) => p.trim().toUpperCase()),
                    heightCm: dto.heightCm ?? null,
                    preferredFoot: dto.preferredFoot ?? null,
                    currentClubId: clubId,
                    marketValueEur: dto.marketValueEur ?? null,
                    dataSource,
                    isSynthetic,
                    dataConfidence: dto.minutesPlayed !== undefined
                        ? round2(Math.min(0.98, Math.max(0.35, 0.35 + (Math.min(dto.minutesPlayed, 1800) / 1800) * 0.63)))
                        : 0.7,
                    dataUpdatedAt: now,
                },
                select: { id: true },
            });
            if (dto.minutesPlayed !== undefined ||
                dto.goals !== undefined ||
                dto.assists !== undefined ||
                dto.scoutIqRating !== undefined) {
                const effectiveCompetitionId = competitionId ??
                    (await tx.competition.findFirst({
                        where: {
                            name: { equals: 'Club Private League', mode: 'insensitive' },
                        },
                        select: { id: true },
                    }))?.id ??
                    (await tx.competition.create({
                        data: {
                            name: 'Club Private League',
                            country,
                            dataSource,
                            isSynthetic,
                        },
                        select: { id: true },
                    })).id;
                const effectiveClubId = clubId ??
                    (await tx.club.findFirst({
                        where: { name: { equals: 'Unattached', mode: 'insensitive' } },
                        select: { id: true },
                    }))?.id ??
                    (await tx.club.create({
                        data: {
                            name: 'Unattached',
                            country,
                            competitionId: effectiveCompetitionId,
                            dataSource,
                            isSynthetic,
                        },
                        select: { id: true },
                    })).id;
                const seasonLabel = dto.seasonLabel?.trim() || '2025/2026';
                const match = seasonLabel.match(/(\d{4})\s*[/-]\s*(\d{2,4})/);
                const startYear = match?.[1]
                    ? Number.parseInt(match[1], 10)
                    : now.getUTCFullYear();
                const endYear = match?.[2]
                    ? match[2].length === 2
                        ? Number.parseInt(`${match[1].slice(0, 2)}${match[2]}`, 10)
                        : Number.parseInt(match[2], 10)
                    : startYear + 1;
                const season = await tx.season.upsert({
                    where: { label: seasonLabel },
                    update: {},
                    create: { label: seasonLabel, startYear, endYear, isCurrent: false },
                    select: { id: true },
                });
                const minutesPlayed = dto.minutesPlayed ?? 0;
                const nineties = minutesPlayed / 90;
                const goals = dto.goals ?? 0;
                const assists = dto.assists ?? 0;
                const per90Metrics = {
                    goalsPer90: nineties > 0 ? round2(goals / nineties) : 0,
                    assistsPer90: nineties > 0 ? round2(assists / nineties) : 0,
                    xgPer90: 0,
                    xaPer90: 0,
                    progressivePassesPer90: 0,
                    progressiveCarriesPer90: 0,
                    pressuresPer90: 0,
                    interceptionsPer90: 0,
                    tacklesWonPer90: 0,
                    aerialWinPct: 0,
                };
                await tx.playerSeasonStat.create({
                    data: {
                        playerId: player.id,
                        seasonId: season.id,
                        clubId: effectiveClubId,
                        competitionId: effectiveCompetitionId,
                        minutesPlayed,
                        goals,
                        assists,
                        per90Metrics: per90Metrics,
                        percentiles: {
                            peerGroup: dto.primaryPosition.trim().toUpperCase(),
                            goalsPer90: 50,
                            assistsPer90: 50,
                            xgPer90: 50,
                            xaPer90: 50,
                            progressivePassesPer90: 50,
                            progressiveCarriesPer90: 50,
                            pressuresPer90: 50,
                            interceptionsPer90: 50,
                            tacklesWonPer90: 50,
                            aerialWinPct: 50,
                        },
                        scoutIqRating: dto.scoutIqRating ?? null,
                        sampleSizeSufficient: minutesPlayed >= 450,
                        dataSource,
                        dataConfidence: minutesPlayed >= 450 ? 0.75 : 0.45,
                        isSynthetic,
                    },
                });
            }
            return player.id;
        });
        return this.findOne(createdId, workspaceId);
    }
    async findOne(id, workspaceId) {
        const player = await this.prisma.player.findFirst({
            where: {
                AND: [{ id }, this.buildVisibilityWhere(workspaceId)],
            },
            include: PLAYER_INCLUDE,
        });
        if (!player) {
            throw new NotFoundException(`Player with id "${id}" not found.`);
        }
        return this.serializeFullProfile(player);
    }
    async comparePlayers(ids, workspaceId) {
        await this.subscriptionEnforcement?.assertCompareCapacity(workspaceId, ids.length);
        const players = await this.prisma.player.findMany({
            where: {
                AND: [{ id: { in: ids } }, this.buildVisibilityWhere(workspaceId)],
            },
            include: PLAYER_INCLUDE,
        });
        const byId = new Map(players.map((p) => [p.id, p]));
        const missingIds = ids.filter((id) => !byId.has(id));
        if (missingIds.length > 0) {
            throw new NotFoundException(`Player(s) not found for comparison: ${missingIds.join(', ')}`);
        }
        const ordered = ids.map((id) => this.serializeFullProfile(byId.get(id)));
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
    async getDiscoveryCohorts(workspaceId, scope = 'ALL') {
        const players = await this.prisma.player.findMany({
            where: {
                AND: [
                    {
                        seasonStats: {
                            some: { minutesPlayed: { gte: DISCOVERY_MIN_MINUTES } },
                        },
                    },
                    this.buildScopeWhere(workspaceId, scope),
                ],
            },
            include: PLAYER_INCLUDE,
        });
        const eligible = players
            .map((player) => {
            const latestStat = player.seasonStats[0];
            const minutesPlayed = latestStat?.minutesPlayed ?? null;
            if (!latestStat ||
                minutesPlayed === null ||
                minutesPlayed < DISCOVERY_MIN_MINUTES) {
                return null;
            }
            return {
                player,
                latestStat,
                minutesPlayed,
                age: computeAge(player.dateOfBirth),
            };
        })
            .filter((entry) => entry !== null);
        const toDiscoveryItem = (entry, highlightMetric) => ({
            id: entry.player.id,
            workspaceId: entry.player.workspaceId ?? null,
            scope: entry.player.workspaceId ? 'CLUB_PRIVATE' : 'GLOBAL_CATALOG',
            fullName: entry.player.fullName,
            age: entry.age,
            nationality: entry.player.nationality,
            primaryPosition: entry.player.primaryPosition,
            clubName: entry.player.currentClub?.name ?? null,
            minutesPlayed: entry.minutesPlayed,
            marketValueEur: entry.player.marketValueEur ?? null,
            scoutIqRating: entry.latestStat.scoutIqRating,
            isSynthetic: entry.player.isSynthetic,
            highlightMetric,
        });
        const buildTopCohort = (scorer) => {
            const scored = eligible
                .map((entry) => {
                const result = scorer(entry);
                return result ? { entry, ...result } : null;
            })
                .filter((item) => item !== null)
                .sort((a, b) => {
                const diff = b.sortScore - a.sortScore;
                if (diff !== 0)
                    return diff;
                const minDiff = b.entry.minutesPlayed - a.entry.minutesPlayed;
                if (minDiff !== 0)
                    return minDiff;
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
            if (rawProg === null)
                return null;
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
            if (expectedGoals === null || expectedAssists === null)
                return null;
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
            if (tacklesWon === null || interceptions === null)
                return null;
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
    async exportPlayerPdfDossier(playerId, workspaceMember, actorUserId) {
        const player = await this.prisma.player.findFirst({
            where: {
                AND: [
                    { id: playerId },
                    this.buildVisibilityWhere(workspaceMember.workspaceId),
                ],
            },
            include: PLAYER_INCLUDE,
        });
        if (!player) {
            throw new NotFoundException(`Player with id "${playerId}" not found.`);
        }
        await this.subscriptionEnforcement?.assertAndRecordExportUsage(workspaceMember.workspaceId, {
            actorUserId,
            entityTitle: player.fullName,
            entityLink: `/players/${player.id}`,
            format: 'PDF',
        });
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
                    per90Metrics: latestStat.per90Metrics,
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
    buildVisibilityWhere(workspaceId) {
        return {
            OR: [{ workspaceId: null }, { workspaceId }],
        };
    }
    buildScopeWhere(workspaceId, scope = 'ALL') {
        const visibilityWhere = this.buildVisibilityWhere(workspaceId);
        if (scope === 'GLOBAL') {
            return { AND: [visibilityWhere, { workspaceId: null }] };
        }
        if (scope === 'PRIVATE') {
            return { AND: [visibilityWhere, { workspaceId }] };
        }
        return visibilityWhere;
    }
    buildWhereClause(workspaceId, query) {
        const andConditions = [];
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
            const dobFilter = {};
            if (query.minAge !== undefined) {
                dobFilter.lte = new Date(Date.UTC(now.getUTCFullYear() - query.minAge, now.getUTCMonth(), now.getUTCDate()));
            }
            if (query.maxAge !== undefined) {
                dobFilter.gte = new Date(Date.UTC(now.getUTCFullYear() - query.maxAge - 1, now.getUTCMonth(), now.getUTCDate() + 1));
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
        const existingFilters = andConditions.length > 0 ? { AND: andConditions } : {};
        const scopeWhere = this.buildScopeWhere(workspaceId, query.scope);
        return andConditions.length > 0
            ? { AND: [existingFilters, scopeWhere] }
            : scopeWhere;
    }
    buildSqlOrderBy(sortBy, sortOrder) {
        if (sortBy === 'age') {
            const dobOrder = sortOrder === 'asc' ? 'desc' : 'asc';
            return [{ dateOfBirth: dobOrder }, { fullName: 'asc' }];
        }
        if (sortBy === 'marketValueEur') {
            return [{ marketValueEur: sortOrder }, { fullName: 'asc' }];
        }
        return [{ fullName: sortOrder }];
    }
    serializeListItem(player) {
        const latestStat = player.seasonStats[0] ?? null;
        return {
            id: player.id,
            workspaceId: player.workspaceId ?? null,
            scope: player.workspaceId
                ? 'CLUB_PRIVATE'
                : 'GLOBAL_CATALOG',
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
    serializeFullProfile(player) {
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
};
PlayersService = __decorate([
    Injectable(),
    __param(1, Optional()),
    __metadata("design:paramtypes", [PrismaService,
        SubscriptionEnforcementService])
], PlayersService);
export { PlayersService };
//# sourceMappingURL=players.service.js.map