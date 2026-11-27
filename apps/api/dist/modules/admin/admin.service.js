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
import { Injectable, NotFoundException, Optional, } from '@nestjs/common';
import { PlanTier, SubscriptionStatus, WorkspaceRole, } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ActivityService } from '../workspaces/activity.service.js';
import { AdminCsvImportService, } from './admin-csv-import.service.js';
const SAMPLE_MIN_MINUTES = 450;
function round2(value) {
    return Math.round(value * 100) / 100;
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
function estimateDateOfBirth(age) {
    if (age === undefined || Number.isNaN(age)) {
        return null;
    }
    const currentYear = new Date().getUTCFullYear();
    return new Date(Date.UTC(currentYear - age, 0, 1));
}
function parseSeasonYears(seasonLabel) {
    const match = seasonLabel.match(/(\d{4})\s*[/-]\s*(\d{2,4})/);
    if (match?.[1] && match?.[2]) {
        const startYear = Number.parseInt(match[1], 10);
        const rawEnd = match[2];
        const endYear = rawEnd.length === 2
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
function toPeerGroup(position) {
    const pos = position.trim().toUpperCase();
    if (pos === 'GK')
        return 'GK';
    if (pos === 'CB')
        return 'CB';
    if (pos === 'LB' || pos === 'RB' || pos === 'LWB' || pos === 'RWB') {
        return 'FB';
    }
    if (pos === 'CDM' || pos === 'CM')
        return 'DM_CM';
    if (pos === 'CAM' ||
        pos === 'RW' ||
        pos === 'LW' ||
        pos === 'RM' ||
        pos === 'LM') {
        return 'AM_W';
    }
    return 'ST';
}
function buildPer90Metrics(dto, existing, minutesOverride) {
    const minutes = minutesOverride ?? dto.minutesPlayed ?? 0;
    const nineties = minutes / 90;
    const fromRaw = (rawVal, existingVal) => {
        if (rawVal !== undefined && nineties > 0) {
            return round2(rawVal / nineties);
        }
        return typeof existingVal === 'number' ? existingVal : 0;
    };
    return {
        goalsPer90: dto.goalsPer90 !== undefined
            ? round2(dto.goalsPer90)
            : fromRaw(dto.goals, existing?.goalsPer90),
        assistsPer90: dto.assistsPer90 !== undefined
            ? round2(dto.assistsPer90)
            : fromRaw(dto.assists, existing?.assistsPer90),
        xgPer90: dto.xgPer90 !== undefined
            ? round2(dto.xgPer90)
            : fromRaw(dto.expectedGoals, existing?.xgPer90),
        xaPer90: dto.xaPer90 !== undefined
            ? round2(dto.xaPer90)
            : fromRaw(dto.expectedAssists, existing?.xaPer90),
        progressivePassesPer90: dto.progressivePassesPer90 !== undefined
            ? round2(dto.progressivePassesPer90)
            : fromRaw(dto.progressivePasses, existing?.progressivePassesPer90),
        progressiveCarriesPer90: typeof existing?.progressiveCarriesPer90 === 'number'
            ? existing.progressiveCarriesPer90
            : 0,
        pressuresPer90: typeof existing?.pressuresPer90 === 'number' ? existing.pressuresPer90 : 0,
        interceptionsPer90: dto.interceptionsPer90 !== undefined
            ? round2(dto.interceptionsPer90)
            : fromRaw(dto.interceptions, existing?.interceptionsPer90),
        tacklesWonPer90: dto.tacklesWonPer90 !== undefined
            ? round2(dto.tacklesWonPer90)
            : fromRaw(dto.tacklesWon, existing?.tacklesWonPer90),
        aerialWinPct: typeof existing?.aerialWinPct === 'number' ? existing.aerialWinPct : 0,
    };
}
function hasAnyStatField(dto) {
    return (dto.minutesPlayed !== undefined ||
        dto.goals !== undefined ||
        dto.assists !== undefined ||
        dto.expectedGoals !== undefined ||
        dto.expectedAssists !== undefined ||
        dto.progressivePasses !== undefined ||
        dto.tacklesWon !== undefined ||
        dto.interceptions !== undefined ||
        dto.goalsPer90 !== undefined ||
        dto.assistsPer90 !== undefined ||
        dto.xgPer90 !== undefined ||
        dto.xaPer90 !== undefined ||
        dto.progressivePassesPer90 !== undefined ||
        dto.tacklesWonPer90 !== undefined ||
        dto.interceptionsPer90 !== undefined ||
        dto.scoutIqRating !== undefined);
}
const ADMIN_PLAYER_INCLUDE = {
    workspace: {
        select: {
            id: true,
            name: true,
        },
    },
    currentClub: {
        select: {
            id: true,
            name: true,
            country: true,
            competition: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
    },
    seasonStats: {
        include: {
            season: { select: { id: true, label: true } },
            club: { select: { id: true, name: true } },
            competition: { select: { id: true, name: true } },
        },
        orderBy: [{ season: { startYear: 'desc' } }, { updatedAt: 'desc' }],
        take: 1,
    },
};
let AdminService = class AdminService {
    prisma;
    activityService;
    csvImportService;
    constructor(prisma, activityService, csvImportService) {
        this.prisma = prisma;
        this.activityService = activityService;
        this.csvImportService = csvImportService;
    }
    getGlobalPlayersCsvTemplate() {
        if (!this.csvImportService) {
            throw new NotFoundException('CSV import service unavailable.');
        }
        return this.csvImportService.getTemplate();
    }
    importGlobalPlayersCsv(file) {
        if (!this.csvImportService) {
            throw new NotFoundException('CSV import service unavailable.');
        }
        return this.csvImportService.importGlobalCsv(file);
    }
    async getOverview() {
        const [totalWorkspaces, subscriptions, plans, totalPlayers, totalGlobalPlayers, totalUsers,] = await Promise.all([
            this.prisma.workspace.count(),
            this.prisma.subscription.findMany({
                select: {
                    status: true,
                    plan: {
                        select: {
                            code: true,
                            name: true,
                            annualPriceEur: true,
                        },
                    },
                },
            }),
            this.prisma.subscriptionPlan.findMany({
                orderBy: { sortOrder: 'asc' },
                select: {
                    code: true,
                    name: true,
                    annualPriceEur: true,
                },
            }),
            this.prisma.player.count(),
            this.prisma.player.count({ where: { workspaceId: null } }),
            this.prisma.user.count(),
        ]);
        let activeSubscriptions = 0;
        let arr = 0;
        const activeByPlan = new Map();
        for (const sub of subscriptions) {
            if (sub.status === SubscriptionStatus.ACTIVE) {
                activeSubscriptions += 1;
                arr += sub.plan.annualPriceEur ?? 0;
                activeByPlan.set(sub.plan.code, (activeByPlan.get(sub.plan.code) ?? 0) + 1);
            }
        }
        const inactiveSubscriptions = Math.max(0, totalWorkspaces - activeSubscriptions);
        const totalPrivatePlayers = Math.max(0, totalPlayers - totalGlobalPlayers);
        const planBreakdown = plans.map((plan) => {
            const count = activeByPlan.get(plan.code) ?? 0;
            return {
                code: plan.code,
                name: plan.name,
                annualPriceEur: plan.annualPriceEur,
                activeCount: count,
                revenueEur: count * (plan.annualPriceEur ?? 0),
            };
        });
        return {
            totalWorkspaces,
            activeSubscriptions,
            inactiveSubscriptions,
            trialOrPendingWorkspaces: inactiveSubscriptions,
            arr,
            annualRecurringRevenue: arr,
            currency: 'EUR',
            totalPlayers,
            totalGlobalPlayers,
            totalPrivatePlayers,
            totalUsers,
            planBreakdown,
        };
    }
    async listWorkspaces(query) {
        const search = query.search?.trim();
        const andFilters = [];
        if (search) {
            andFilters.push({
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { slug: { contains: search, mode: 'insensitive' } },
                    { country: { contains: search, mode: 'insensitive' } },
                    { league: { contains: search, mode: 'insensitive' } },
                    {
                        members: {
                            some: {
                                user: {
                                    OR: [
                                        { fullName: { contains: search, mode: 'insensitive' } },
                                        { email: { contains: search, mode: 'insensitive' } },
                                    ],
                                },
                            },
                        },
                    },
                ],
            });
        }
        if (query.status || query.planCode) {
            andFilters.push({
                subscription: {
                    ...(query.status ? { status: query.status } : {}),
                    ...(query.planCode ? { plan: { code: query.planCode } } : {}),
                },
            });
        }
        const workspaces = await this.prisma.workspace.findMany({
            where: andFilters.length > 0 ? { AND: andFilters } : undefined,
            include: {
                _count: {
                    select: { members: true },
                },
                members: {
                    orderBy: { createdAt: 'asc' },
                    select: {
                        role: true,
                        user: {
                            select: {
                                id: true,
                                fullName: true,
                                email: true,
                            },
                        },
                    },
                },
                subscription: {
                    include: {
                        plan: {
                            select: {
                                id: true,
                                code: true,
                                name: true,
                                annualPriceEur: true,
                                currency: true,
                            },
                        },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
        return workspaces.map((ws) => {
            const ownerMember = ws.members.find((m) => m.role === WorkspaceRole.CLUB_ADMIN) ??
                ws.members[0] ??
                null;
            return {
                id: ws.id,
                name: ws.name,
                slug: ws.slug,
                country: ws.country,
                league: ws.league,
                isSynthetic: ws.isSynthetic,
                createdAt: ws.createdAt,
                memberCount: ws._count.members,
                owner: ownerMember
                    ? {
                        id: ownerMember.user.id,
                        fullName: ownerMember.user.fullName,
                        email: ownerMember.user.email,
                        role: ownerMember.role,
                    }
                    : null,
                subscription: ws.subscription
                    ? {
                        id: ws.subscription.id,
                        status: ws.subscription.status,
                        planCode: ws.subscription.plan.code,
                        planName: ws.subscription.plan.name,
                        annualPriceEur: ws.subscription.plan.annualPriceEur,
                        currency: ws.subscription.plan.currency,
                        startDate: ws.subscription.startDate,
                        renewalDate: ws.subscription.renewalDate,
                        expiresAt: ws.subscription.expiresAt,
                        paymentStatus: ws.subscription.paymentStatus,
                    }
                    : null,
            };
        });
    }
    async updateWorkspaceSubscription(workspaceId, dto, actorUserId) {
        const workspace = await this.prisma.workspace.findUnique({
            where: { id: workspaceId },
            include: {
                subscription: true,
            },
        });
        if (!workspace) {
            throw new NotFoundException(`Workspace "${workspaceId}" not found.`);
        }
        let targetPlanId = workspace.subscription?.planId;
        let resolvedPlanName = '';
        let resolvedPlanCode = PlanTier.CLUB_STARTER;
        if (dto.planCode) {
            const plan = await this.prisma.subscriptionPlan.findUnique({
                where: { code: dto.planCode },
            });
            if (!plan) {
                throw new NotFoundException(`Subscription plan "${dto.planCode}" not found.`);
            }
            targetPlanId = plan.id;
            resolvedPlanName = plan.name;
            resolvedPlanCode = plan.code;
        }
        else if (targetPlanId) {
            const currentPlan = await this.prisma.subscriptionPlan.findUnique({
                where: { id: targetPlanId },
            });
            if (currentPlan) {
                resolvedPlanName = currentPlan.name;
                resolvedPlanCode = currentPlan.code;
            }
        }
        else {
            const defaultPlan = await this.prisma.subscriptionPlan.findUnique({
                where: { code: PlanTier.CLUB_STARTER },
            });
            if (!defaultPlan) {
                throw new NotFoundException('Default subscription plan CLUB_STARTER is unavailable.');
            }
            targetPlanId = defaultPlan.id;
            resolvedPlanName = defaultPlan.name;
            resolvedPlanCode = defaultPlan.code;
        }
        const now = new Date();
        const defaultExpiry = new Date(now);
        defaultExpiry.setUTCFullYear(defaultExpiry.getUTCFullYear() + 1);
        const nextExpiresAt = dto.expiresAt
            ? new Date(dto.expiresAt)
            : (workspace.subscription?.expiresAt ?? defaultExpiry);
        const nextStatus = dto.status ??
            workspace.subscription?.status ??
            SubscriptionStatus.ACTIVE;
        const nextPaymentStatus = dto.paymentStatus ??
            workspace.subscription?.paymentStatus ??
            (nextStatus === SubscriptionStatus.ACTIVE ? 'PAID' : 'UNPAID');
        const saved = await this.prisma.subscription.upsert({
            where: { workspaceId },
            update: {
                planId: targetPlanId,
                status: nextStatus,
                renewalDate: nextExpiresAt,
                expiresAt: nextExpiresAt,
                paymentStatus: nextPaymentStatus,
            },
            create: {
                workspaceId,
                planId: targetPlanId,
                status: nextStatus,
                startDate: now,
                renewalDate: nextExpiresAt,
                expiresAt: nextExpiresAt,
                paymentStatus: nextPaymentStatus,
                externalRef: `ADMIN-${workspaceId}-${now.getTime()}`,
            },
            include: {
                plan: {
                    select: {
                        code: true,
                        name: true,
                        annualPriceEur: true,
                        currency: true,
                    },
                },
            },
        });
        await this.activityService?.record({
            workspaceId,
            actorUserId,
            actionType: 'SUBSCRIPTION_UPDATED',
            entityTitle: `${resolvedPlanName} (${nextStatus})`,
            entityLink: '/billing',
            metadata: {
                planCode: resolvedPlanCode,
                status: nextStatus,
                expiresAt: saved.expiresAt.toISOString(),
                managedBy: 'SUPER_ADMIN',
            },
        });
        return {
            workspaceId,
            subscription: {
                id: saved.id,
                status: saved.status,
                planCode: saved.plan.code,
                planName: saved.plan.name,
                annualPriceEur: saved.plan.annualPriceEur,
                currency: saved.plan.currency,
                startDate: saved.startDate,
                renewalDate: saved.renewalDate,
                expiresAt: saved.expiresAt,
                paymentStatus: saved.paymentStatus,
            },
        };
    }
    async listPlayers(query) {
        const andConditions = [];
        if (query.search?.trim()) {
            const search = query.search.trim();
            andConditions.push({
                OR: [
                    { fullName: { contains: search, mode: 'insensitive' } },
                    { nationality: { contains: search, mode: 'insensitive' } },
                    { currentClub: { name: { contains: search, mode: 'insensitive' } } },
                ],
            });
        }
        if (query.position?.trim()) {
            andConditions.push({
                primaryPosition: query.position.trim().toUpperCase(),
            });
        }
        if (query.scope === 'GLOBAL') {
            andConditions.push({ workspaceId: null });
        }
        else if (query.scope === 'PRIVATE') {
            andConditions.push({ workspaceId: { not: null } });
        }
        if (query.league?.trim()) {
            const league = query.league.trim();
            andConditions.push({
                OR: [
                    {
                        currentClub: {
                            competition: {
                                name: { contains: league, mode: 'insensitive' },
                            },
                        },
                    },
                    {
                        seasonStats: {
                            some: {
                                competition: {
                                    name: { contains: league, mode: 'insensitive' },
                                },
                            },
                        },
                    },
                ],
            });
        }
        const where = andConditions.length > 0 ? { AND: andConditions } : {};
        const skip = (query.page - 1) * query.limit;
        const [total, players] = await Promise.all([
            this.prisma.player.count({ where }),
            this.prisma.player.findMany({
                where,
                include: ADMIN_PLAYER_INCLUDE,
                orderBy: [{ updatedAt: 'desc' }, { fullName: 'asc' }],
                skip,
                take: query.limit,
            }),
        ]);
        return {
            data: players.map((p) => this.serializeAdminPlayer(p)),
            meta: {
                total,
                page: query.page,
                limit: query.limit,
                totalPages: Math.max(1, Math.ceil(total / query.limit)),
            },
        };
    }
    async createPlayer(dto) {
        const createdId = await this.prisma.$transaction(async (tx) => {
            const dataSource = dto.dataSource?.trim() || 'PLATFORM_ADMIN_ENTRY';
            const isSynthetic = dto.isSynthetic ?? false;
            const country = dto.country?.trim() || dto.nationality.trim();
            let competitionId = null;
            if (dto.leagueName?.trim()) {
                competitionId = await this.resolveOrCreateCompetition(tx, dto.leagueName.trim(), country, dataSource, isSynthetic);
            }
            let clubId = null;
            if (dto.clubName?.trim()) {
                clubId = await this.resolveOrCreateClub(tx, dto.clubName.trim(), country, competitionId, dataSource, isSynthetic);
            }
            const player = await tx.player.create({
                data: {
                    workspaceId: null,
                    fullName: dto.fullName.trim(),
                    dateOfBirth: estimateDateOfBirth(dto.age),
                    nationality: dto.nationality.trim(),
                    primaryPosition: dto.primaryPosition.trim().toUpperCase(),
                    secondaryPositions: (dto.secondaryPositions ?? []).map((p) => p.trim().toUpperCase()),
                    heightCm: dto.heightCm ?? null,
                    preferredFoot: dto.preferredFoot ?? null,
                    currentClubId: clubId,
                    marketValueEur: dto.marketValueEur ?? null,
                    contractExpiresAt: dto.contractExpiresAt
                        ? new Date(dto.contractExpiresAt)
                        : null,
                    dataSource,
                    isSynthetic,
                    dataConfidence: dto.minutesPlayed
                        ? round2(Math.min(0.98, Math.max(0.35, 0.35 + (Math.min(dto.minutesPlayed, 1800) / 1800) * 0.63)))
                        : 0.75,
                    dataUpdatedAt: new Date(),
                },
                select: { id: true },
            });
            if (hasAnyStatField(dto)) {
                const effectiveCompetitionId = competitionId ??
                    (await this.resolveOrCreateCompetition(tx, 'Independent / Global', country, dataSource, isSynthetic));
                const effectiveClubId = clubId ??
                    (await this.resolveOrCreateClub(tx, 'Unattached', country, effectiveCompetitionId, dataSource, isSynthetic));
                const seasonLabel = dto.seasonLabel?.trim() || '2025/2026';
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
                const minutesPlayed = dto.minutesPlayed ?? 900;
                const per90Metrics = buildPer90Metrics(dto, null, minutesPlayed);
                const peerGroup = toPeerGroup(dto.primaryPosition);
                await tx.playerSeasonStat.create({
                    data: {
                        playerId: player.id,
                        seasonId: season.id,
                        clubId: effectiveClubId,
                        competitionId: effectiveCompetitionId,
                        minutesPlayed,
                        goals: dto.goals ??
                            Math.round((per90Metrics.goalsPer90 * minutesPlayed) / 90),
                        assists: dto.assists ??
                            Math.round((per90Metrics.assistsPer90 * minutesPlayed) / 90),
                        expectedGoals: dto.expectedGoals ??
                            round2((per90Metrics.xgPer90 * minutesPlayed) / 90),
                        expectedAssists: dto.expectedAssists ??
                            round2((per90Metrics.xaPer90 * minutesPlayed) / 90),
                        progressivePasses: dto.progressivePasses ??
                            Math.round((per90Metrics.progressivePassesPer90 * minutesPlayed) / 90),
                        tacklesWon: dto.tacklesWon ??
                            Math.round((per90Metrics.tacklesWonPer90 * minutesPlayed) / 90),
                        interceptions: dto.interceptions ??
                            Math.round((per90Metrics.interceptionsPer90 * minutesPlayed) / 90),
                        per90Metrics: per90Metrics,
                        percentiles: {
                            peerGroup,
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
                        scoutIqRating: dto.scoutIqRating ?? 74.0,
                        sampleSizeSufficient: minutesPlayed >= SAMPLE_MIN_MINUTES,
                        dataSource,
                        dataConfidence: 0.8,
                        isSynthetic,
                    },
                });
            }
            return player.id;
        });
        const fullPlayer = await this.prisma.player.findUnique({
            where: { id: createdId },
            include: ADMIN_PLAYER_INCLUDE,
        });
        if (!fullPlayer) {
            throw new NotFoundException(`Player "${createdId}" not found.`);
        }
        return this.serializeAdminPlayer(fullPlayer);
    }
    async updatePlayer(playerId, dto) {
        const existing = await this.prisma.player.findUnique({
            where: { id: playerId },
            include: ADMIN_PLAYER_INCLUDE,
        });
        if (!existing) {
            throw new NotFoundException(`Player "${playerId}" not found.`);
        }
        await this.prisma.$transaction(async (tx) => {
            const dataSource = dto.dataSource?.trim() || existing.dataSource;
            const isSynthetic = dto.isSynthetic ?? existing.isSynthetic;
            const country = dto.country?.trim() ||
                existing.currentClub?.country ||
                dto.nationality?.trim() ||
                existing.nationality;
            let competitionId = existing.currentClub?.competition?.id ?? null;
            if (dto.leagueName !== undefined && dto.leagueName.trim()) {
                competitionId = await this.resolveOrCreateCompetition(tx, dto.leagueName.trim(), country, dataSource, isSynthetic);
            }
            let clubId = existing.currentClubId;
            if (dto.clubName !== undefined && dto.clubName.trim()) {
                clubId = await this.resolveOrCreateClub(tx, dto.clubName.trim(), country, competitionId, dataSource, isSynthetic);
            }
            else if (clubId && competitionId && dto.leagueName?.trim()) {
                await tx.club.update({
                    where: { id: clubId },
                    data: { competitionId },
                });
            }
            await tx.player.update({
                where: { id: playerId },
                data: {
                    ...(dto.fullName !== undefined
                        ? { fullName: dto.fullName.trim() }
                        : {}),
                    ...(dto.age !== undefined
                        ? { dateOfBirth: estimateDateOfBirth(dto.age) }
                        : {}),
                    ...(dto.nationality !== undefined
                        ? { nationality: dto.nationality.trim() }
                        : {}),
                    ...(dto.primaryPosition !== undefined
                        ? { primaryPosition: dto.primaryPosition.trim().toUpperCase() }
                        : {}),
                    ...(dto.secondaryPositions !== undefined
                        ? {
                            secondaryPositions: dto.secondaryPositions.map((p) => p.trim().toUpperCase()),
                        }
                        : {}),
                    ...(dto.heightCm !== undefined ? { heightCm: dto.heightCm } : {}),
                    ...(dto.preferredFoot !== undefined
                        ? { preferredFoot: dto.preferredFoot }
                        : {}),
                    ...(dto.marketValueEur !== undefined
                        ? { marketValueEur: dto.marketValueEur }
                        : {}),
                    ...(dto.contractExpiresAt !== undefined
                        ? {
                            contractExpiresAt: dto.contractExpiresAt
                                ? new Date(dto.contractExpiresAt)
                                : null,
                        }
                        : {}),
                    ...(clubId !== existing.currentClubId
                        ? { currentClubId: clubId }
                        : {}),
                    ...(dto.dataSource !== undefined ? { dataSource } : {}),
                    ...(dto.isSynthetic !== undefined ? { isSynthetic } : {}),
                    dataUpdatedAt: new Date(),
                },
            });
            if (hasAnyStatField(dto)) {
                const latestStat = existing.seasonStats[0] ?? null;
                const effectiveMinutes = dto.minutesPlayed ?? latestStat?.minutesPlayed ?? 900;
                const existingPer90 = latestStat?.per90Metrics ?? null;
                const mergedPer90 = buildPer90Metrics(dto, existingPer90, effectiveMinutes);
                if (latestStat) {
                    await tx.playerSeasonStat.update({
                        where: { id: latestStat.id },
                        data: {
                            ...(dto.minutesPlayed !== undefined
                                ? { minutesPlayed: dto.minutesPlayed }
                                : {}),
                            ...(dto.goals !== undefined ? { goals: dto.goals } : {}),
                            ...(dto.assists !== undefined ? { assists: dto.assists } : {}),
                            ...(dto.expectedGoals !== undefined
                                ? { expectedGoals: dto.expectedGoals }
                                : {}),
                            ...(dto.expectedAssists !== undefined
                                ? { expectedAssists: dto.expectedAssists }
                                : {}),
                            ...(dto.progressivePasses !== undefined
                                ? { progressivePasses: dto.progressivePasses }
                                : {}),
                            ...(dto.tacklesWon !== undefined
                                ? { tacklesWon: dto.tacklesWon }
                                : {}),
                            ...(dto.interceptions !== undefined
                                ? { interceptions: dto.interceptions }
                                : {}),
                            ...(dto.scoutIqRating !== undefined
                                ? { scoutIqRating: dto.scoutIqRating }
                                : {}),
                            per90Metrics: mergedPer90,
                            sampleSizeSufficient: effectiveMinutes >= SAMPLE_MIN_MINUTES,
                        },
                    });
                }
                else {
                    const effectiveCompId = competitionId ??
                        (await this.resolveOrCreateCompetition(tx, 'Independent / Global', country, dataSource, isSynthetic));
                    const effectiveClubId = clubId ??
                        (await this.resolveOrCreateClub(tx, 'Unattached', country, effectiveCompId, dataSource, isSynthetic));
                    const seasonLabel = dto.seasonLabel?.trim() || '2025/2026';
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
                    await tx.playerSeasonStat.create({
                        data: {
                            playerId,
                            seasonId: season.id,
                            clubId: effectiveClubId,
                            competitionId: effectiveCompId,
                            minutesPlayed: effectiveMinutes,
                            goals: dto.goals ?? 0,
                            assists: dto.assists ?? 0,
                            expectedGoals: dto.expectedGoals ?? 0,
                            expectedAssists: dto.expectedAssists ?? 0,
                            progressivePasses: dto.progressivePasses ?? 0,
                            tacklesWon: dto.tacklesWon ?? 0,
                            interceptions: dto.interceptions ?? 0,
                            per90Metrics: mergedPer90,
                            percentiles: {
                                peerGroup: toPeerGroup(dto.primaryPosition ?? existing.primaryPosition),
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
                            scoutIqRating: dto.scoutIqRating ?? 74.0,
                            sampleSizeSufficient: effectiveMinutes >= SAMPLE_MIN_MINUTES,
                            dataSource,
                            dataConfidence: 0.8,
                            isSynthetic,
                        },
                    });
                }
            }
        });
        const refreshed = await this.prisma.player.findUnique({
            where: { id: playerId },
            include: ADMIN_PLAYER_INCLUDE,
        });
        if (!refreshed) {
            throw new NotFoundException(`Player "${playerId}" not found.`);
        }
        return this.serializeAdminPlayer(refreshed);
    }
    async deletePlayer(playerId) {
        const existing = await this.prisma.player.findUnique({
            where: { id: playerId },
            select: { id: true },
        });
        if (!existing) {
            throw new NotFoundException(`Player "${playerId}" not found.`);
        }
        await this.prisma.player.delete({
            where: { id: playerId },
        });
        return { deleted: true, id: playerId };
    }
    async resolveOrCreateCompetition(tx, name, country, dataSource, isSynthetic) {
        const existing = await tx.competition.findFirst({
            where: { name: { equals: name, mode: 'insensitive' } },
            select: { id: true },
        });
        if (existing) {
            return existing.id;
        }
        const created = await tx.competition.create({
            data: {
                name,
                country,
                dataSource,
                isSynthetic,
            },
            select: { id: true },
        });
        return created.id;
    }
    async resolveOrCreateClub(tx, name, country, competitionId, dataSource, isSynthetic) {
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
            return existing.id;
        }
        const created = await tx.club.create({
            data: {
                name,
                country,
                competitionId,
                dataSource,
                isSynthetic,
            },
            select: { id: true },
        });
        return created.id;
    }
    serializeAdminPlayer(player) {
        const latestStat = player.seasonStats[0] ?? null;
        const per90 = latestStat?.per90Metrics ?? null;
        return {
            id: player.id,
            workspaceId: player.workspaceId ?? null,
            workspaceName: player.workspace?.name ?? null,
            scope: player.workspaceId === null
                ? 'GLOBAL'
                : (player.workspace?.name ?? 'PRIVATE'),
            fullName: player.fullName,
            age: computeAge(player.dateOfBirth),
            nationality: player.nationality,
            primaryPosition: player.primaryPosition,
            secondaryPositions: player.secondaryPositions,
            heightCm: player.heightCm,
            preferredFoot: player.preferredFoot,
            marketValueEur: player.marketValueEur,
            contractExpiresAt: player.contractExpiresAt,
            dataSource: player.dataSource,
            isSynthetic: player.isSynthetic,
            clubId: player.currentClub?.id ?? null,
            clubName: player.currentClub?.name ?? null,
            leagueName: player.currentClub?.competition?.name ??
                latestStat?.competition.name ??
                null,
            latestStat: latestStat
                ? {
                    id: latestStat.id,
                    seasonLabel: latestStat.season.label,
                    minutesPlayed: latestStat.minutesPlayed,
                    goals: latestStat.goals,
                    assists: latestStat.assists,
                    expectedGoals: latestStat.expectedGoals,
                    expectedAssists: latestStat.expectedAssists,
                    progressivePasses: latestStat.progressivePasses,
                    tacklesWon: latestStat.tacklesWon,
                    interceptions: latestStat.interceptions,
                    scoutIqRating: latestStat.scoutIqRating,
                    per90Metrics: per90,
                }
                : null,
            updatedAt: player.updatedAt,
        };
    }
};
AdminService = __decorate([
    Injectable(),
    __param(1, Optional()),
    __param(2, Optional()),
    __metadata("design:paramtypes", [PrismaService,
        ActivityService,
        AdminCsvImportService])
], AdminService);
export { AdminService };
//# sourceMappingURL=admin.service.js.map