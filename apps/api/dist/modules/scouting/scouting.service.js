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
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, Optional, } from '@nestjs/common';
import { AssignmentStatus, PipelineStage, WorkspaceRole, } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SubscriptionEnforcementService } from '../billing/subscription-enforcement.service.js';
import { ActivityService } from '../workspaces/activity.service.js';
function escapeCsvCell(value) {
    if (value === null || value === undefined) {
        return '';
    }
    const str = String(value);
    if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}
function computeAgeFromDob(dateOfBirth) {
    if (!dateOfBirth) {
        return null;
    }
    const today = new Date();
    let age = today.getUTCFullYear() - dateOfBirth.getUTCFullYear();
    const monthDiff = today.getUTCMonth() - dateOfBirth.getUTCMonth();
    if (monthDiff < 0 ||
        (monthDiff === 0 && today.getUTCDate() < dateOfBirth.getUTCDate())) {
        age -= 1;
    }
    return age;
}
const PRIORITY_RANK = {
    HIGH: 0,
    MEDIUM: 1,
    LOW: 2,
};
const PLAYER_SUMMARY_SELECT = {
    id: true,
    fullName: true,
    nationality: true,
    primaryPosition: true,
    dateOfBirth: true,
    marketValueEur: true,
    isSynthetic: true,
    dataSource: true,
    currentClub: {
        select: {
            id: true,
            name: true,
            shortName: true,
        },
    },
    seasonStats: {
        select: {
            minutesPlayed: true,
            scoutIqRating: true,
            per90Metrics: true,
            percentiles: true,
            sampleSizeSufficient: true,
        },
        orderBy: [{ season: { startYear: 'desc' } }, { updatedAt: 'desc' }],
        take: 1,
    },
};
let ScoutingService = class ScoutingService {
    prisma;
    subscriptionEnforcement;
    activityService;
    constructor(prisma, subscriptionEnforcement, activityService) {
        this.prisma = prisma;
        this.subscriptionEnforcement = subscriptionEnforcement;
        this.activityService = activityService;
    }
    async createShortlist(workspaceId, userId, dto) {
        await this.subscriptionEnforcement?.assertShortlistCapacity(workspaceId);
        return this.prisma.shortlist.create({
            data: {
                workspaceId,
                createdById: userId,
                name: dto.name.trim(),
                description: dto.description?.trim() ?? null,
                priority: dto.priority,
            },
            include: {
                _count: { select: { players: true } },
            },
        });
    }
    async listShortlists(workspaceId) {
        const shortlists = await this.prisma.shortlist.findMany({
            where: { workspaceId },
            include: {
                _count: { select: { players: true } },
                createdBy: {
                    select: { id: true, fullName: true, email: true },
                },
                players: {
                    where: { workspaceId },
                    include: {
                        player: { select: PLAYER_SUMMARY_SELECT },
                    },
                    orderBy: { addedAt: 'desc' },
                },
            },
            orderBy: { updatedAt: 'desc' },
        });
        return shortlists.map(({ _count, ...shortlist }) => ({
            ...shortlist,
            playerCount: _count.players,
        }));
    }
    async addPlayerToShortlist(workspaceId, shortlistId, dto) {
        const [shortlist, player] = await Promise.all([
            this.prisma.shortlist.findFirst({
                where: { id: shortlistId, workspaceId },
                select: { id: true },
            }),
            this.prisma.player.findFirst({
                where: {
                    AND: [
                        { id: dto.playerId },
                        { OR: [{ workspaceId: null }, { workspaceId }] },
                    ],
                },
                select: { id: true },
            }),
        ]);
        if (!shortlist) {
            throw new NotFoundException(`Shortlist "${shortlistId}" not found.`);
        }
        if (!player) {
            throw new NotFoundException(`Player "${dto.playerId}" not found.`);
        }
        const existing = await this.prisma.shortlistPlayer.findFirst({
            where: { shortlistId, playerId: dto.playerId, workspaceId },
            select: { id: true },
        });
        if (existing) {
            throw new ConflictException('Player is already on this shortlist.');
        }
        await this.subscriptionEnforcement?.assertShortlistPlayerCapacity(workspaceId);
        return this.prisma.shortlistPlayer.create({
            data: {
                workspaceId,
                shortlistId,
                playerId: dto.playerId,
                priority: dto.priority,
                notes: dto.notes?.trim() ?? null,
            },
            include: {
                player: { select: PLAYER_SUMMARY_SELECT },
            },
        });
    }
    async removePlayerFromShortlist(workspaceId, shortlistId, playerId) {
        const shortlist = await this.prisma.shortlist.findFirst({
            where: { id: shortlistId, workspaceId },
            select: { id: true },
        });
        if (!shortlist) {
            throw new NotFoundException(`Shortlist "${shortlistId}" not found.`);
        }
        const entry = await this.prisma.shortlistPlayer.findFirst({
            where: { shortlistId, playerId, workspaceId },
            select: { id: true },
        });
        if (!entry) {
            throw new NotFoundException(`Player "${playerId}" is not in shortlist "${shortlistId}".`);
        }
        await this.prisma.shortlistPlayer.deleteMany({
            where: { id: entry.id, workspaceId },
        });
        return { deleted: true, shortlistId, playerId };
    }
    async exportShortlistCsv(workspaceId, shortlistId, actorUserId) {
        const shortlist = await this.prisma.shortlist.findFirst({
            where: { id: shortlistId, workspaceId },
            select: {
                id: true,
                name: true,
                players: {
                    where: { workspaceId },
                    orderBy: [{ priority: 'asc' }, { addedAt: 'desc' }],
                    select: {
                        priority: true,
                        notes: true,
                        player: {
                            select: {
                                fullName: true,
                                dateOfBirth: true,
                                nationality: true,
                                primaryPosition: true,
                                marketValueEur: true,
                                isSynthetic: true,
                                currentClub: {
                                    select: { name: true },
                                },
                                seasonStats: {
                                    select: {
                                        minutesPlayed: true,
                                        goals: true,
                                        assists: true,
                                        expectedGoals: true,
                                        expectedAssists: true,
                                        scoutIqRating: true,
                                    },
                                    orderBy: [
                                        { season: { startYear: 'desc' } },
                                        { updatedAt: 'desc' },
                                    ],
                                    take: 1,
                                },
                            },
                        },
                    },
                },
            },
        });
        if (!shortlist) {
            throw new NotFoundException(`Shortlist "${shortlistId}" not found.`);
        }
        await this.subscriptionEnforcement?.assertAndRecordExportUsage(workspaceId, {
            actorUserId,
            entityTitle: shortlist.name,
            entityLink: '/shortlists',
            format: 'CSV',
        });
        const headers = [
            'Full Name',
            'Age',
            'Nationality',
            'Primary Position',
            'Club',
            'Market Value (EUR)',
            'Minutes Played',
            'Goals',
            'Assists',
            'xG',
            'xA',
            'ScoutIQ Rating',
            'Shortlist Priority',
            'Notes',
            'Is Synthetic',
        ];
        const rows = shortlist.players.map((entry) => {
            const stat = entry.player.seasonStats[0] ?? null;
            const age = computeAgeFromDob(entry.player.dateOfBirth);
            return [
                entry.player.fullName,
                age,
                entry.player.nationality,
                entry.player.primaryPosition,
                entry.player.currentClub?.name ?? null,
                entry.player.marketValueEur,
                stat?.minutesPlayed ?? null,
                stat?.goals ?? null,
                stat?.assists ?? null,
                stat?.expectedGoals ?? null,
                stat?.expectedAssists ?? null,
                stat?.scoutIqRating !== null && stat?.scoutIqRating !== undefined
                    ? Number(stat.scoutIqRating.toFixed(1))
                    : null,
                entry.priority,
                entry.notes,
                entry.player.isSynthetic ? 'true' : 'false',
            ]
                .map((cell) => escapeCsvCell(cell))
                .join(',');
        });
        const csv = `\uFEFF${[headers.map((h) => escapeCsvCell(h)).join(','), ...rows].join('\r\n')}\r\n`;
        return {
            csv,
            filename: `scoutiq-shortlist-${shortlist.id}.csv`,
        };
    }
    async createReport(workspaceId, authorId, dto) {
        const player = await this.prisma.player.findFirst({
            where: {
                AND: [
                    { id: dto.playerId },
                    { OR: [{ workspaceId: null }, { workspaceId }] },
                ],
            },
            select: { id: true },
        });
        if (!player) {
            throw new NotFoundException(`Player "${dto.playerId}" not found.`);
        }
        if (dto.assignmentId) {
            const assignment = await this.prisma.scoutAssignment.findFirst({
                where: { id: dto.assignmentId, workspaceId },
                select: { id: true },
            });
            if (!assignment) {
                throw new NotFoundException(`Scout assignment "${dto.assignmentId}" not found in this workspace.`);
            }
        }
        const subRatings = [
            dto.technicalRating,
            dto.tacticalRating,
            dto.physicalRating,
            dto.mentalRating,
        ].filter((v) => v !== undefined);
        const overallRating = dto.overallRating ??
            (subRatings.length > 0
                ? Math.round((subRatings.reduce((sum, v) => sum + v, 0) / subRatings.length) *
                    10) / 10
                : undefined);
        if (overallRating === undefined) {
            throw new BadRequestException('Either overallRating or at least one evaluation rating (technical, tactical, physical, mental) is required.');
        }
        await this.subscriptionEnforcement?.assertAndRecordReportUsage(workspaceId);
        const report = await this.prisma.scoutingReport.create({
            data: {
                workspaceId,
                playerId: dto.playerId,
                authorId,
                assignmentId: dto.assignmentId ?? null,
                matchContext: dto.matchContext?.trim() ?? null,
                matchDate: dto.matchDate ? new Date(dto.matchDate) : null,
                minutesObserved: dto.minutesObserved ?? null,
                technicalRating: dto.technicalRating ?? null,
                tacticalRating: dto.tacticalRating ?? null,
                physicalRating: dto.physicalRating ?? null,
                mentalRating: dto.mentalRating ?? null,
                overallRating,
                strengths: dto.strengths?.trim() ?? null,
                weaknesses: dto.weaknesses?.trim() ?? null,
                summary: dto.overallAssessment?.trim() ?? null,
                recommendation: dto.recommendation,
            },
            include: {
                player: { select: PLAYER_SUMMARY_SELECT },
                author: { select: { id: true, fullName: true, email: true } },
            },
        });
        await this.activityService?.record({
            workspaceId,
            actorUserId: authorId,
            actionType: 'REPORT_CREATED',
            entityTitle: report.player.fullName,
            entityLink: `/players/${report.playerId}?tab=reports`,
            metadata: {
                reportId: report.id,
                playerId: report.playerId,
                recommendation: report.recommendation,
                overallRating: report.overallRating,
            },
        });
        return {
            ...report,
            overallAssessment: report.summary,
        };
    }
    async listReports(workspaceId, query) {
        const reports = await this.prisma.scoutingReport.findMany({
            where: {
                workspaceId,
                ...(query.playerId ? { playerId: query.playerId } : {}),
            },
            include: {
                player: { select: PLAYER_SUMMARY_SELECT },
                author: { select: { id: true, fullName: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
        return reports.map((report) => ({
            ...report,
            overallAssessment: report.summary,
        }));
    }
    async createPipelineEntry(workspaceId, dto) {
        const player = await this.prisma.player.findFirst({
            where: {
                AND: [
                    { id: dto.playerId },
                    { OR: [{ workspaceId: null }, { workspaceId }] },
                ],
            },
            select: { id: true },
        });
        if (!player) {
            throw new NotFoundException(`Player "${dto.playerId}" not found.`);
        }
        if (dto.assignedScoutId) {
            const scoutMember = await this.prisma.workspaceMember.findUnique({
                where: {
                    workspaceId_userId: {
                        workspaceId,
                        userId: dto.assignedScoutId,
                    },
                },
                select: { id: true },
            });
            if (!scoutMember) {
                throw new NotFoundException(`Assigned scout "${dto.assignedScoutId}" is not a member of this workspace.`);
            }
        }
        const existing = await this.prisma.pipelineEntry.findFirst({
            where: { workspaceId, playerId: dto.playerId },
            select: { id: true },
        });
        if (existing) {
            throw new ConflictException('Player is already tracked in this workspace pipeline.');
        }
        return this.prisma.pipelineEntry.create({
            data: {
                workspaceId,
                playerId: dto.playerId,
                stage: dto.stage,
                priority: dto.priority,
                assignedScoutId: dto.assignedScoutId ?? null,
                notes: dto.notes?.trim() ?? null,
            },
            include: {
                player: { select: PLAYER_SUMMARY_SELECT },
                assignedScout: { select: { id: true, fullName: true, email: true } },
            },
        });
    }
    async listPipeline(workspaceId) {
        return this.prisma.pipelineEntry.findMany({
            where: { workspaceId },
            include: {
                player: { select: PLAYER_SUMMARY_SELECT },
                assignedScout: { select: { id: true, fullName: true, email: true } },
            },
            orderBy: { stageUpdatedAt: 'desc' },
        });
    }
    async updatePipelineStage(workspaceId, entryId, dto, actorUserId) {
        const existing = await this.prisma.pipelineEntry.findFirst({
            where: { id: entryId, workspaceId },
            select: { id: true, stage: true },
        });
        if (!existing) {
            throw new NotFoundException(`Pipeline entry "${entryId}" not found in this workspace.`);
        }
        await this.prisma.pipelineEntry.updateMany({
            where: { id: entryId, workspaceId },
            data: {
                stage: dto.stage,
                stageUpdatedAt: new Date(),
                ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
                ...(dto.notes !== undefined ? { notes: dto.notes.trim() } : {}),
            },
        });
        const updated = await this.prisma.pipelineEntry.findFirst({
            where: { id: entryId, workspaceId },
            include: {
                player: { select: PLAYER_SUMMARY_SELECT },
                assignedScout: { select: { id: true, fullName: true, email: true } },
            },
        });
        if (updated && existing.stage !== updated.stage) {
            await this.activityService?.record({
                workspaceId,
                actorUserId,
                actionType: 'PIPELINE_MOVED',
                entityTitle: `${updated.player.fullName} · ${updated.stage}`,
                entityLink: '/pipeline',
                metadata: {
                    entryId: updated.id,
                    playerId: updated.playerId,
                    fromStage: existing.stage,
                    toStage: updated.stage,
                },
            });
        }
        return updated;
    }
    async listAssignments(workspaceId, query) {
        return this.prisma.scoutingAssignment.findMany({
            where: {
                workspaceId,
                ...(query.assigneeId ? { assignedToUserId: query.assigneeId } : {}),
                ...(query.status ? { status: query.status } : {}),
            },
            include: {
                player: { select: PLAYER_SUMMARY_SELECT },
                assignedTo: { select: { id: true, fullName: true, email: true } },
                assignedBy: { select: { id: true, fullName: true, email: true } },
            },
            orderBy: [{ createdAt: 'desc' }],
        });
    }
    async createAssignment(workspaceId, assignedByUserId, dto) {
        const [player, assigneeMembership] = await Promise.all([
            this.prisma.player.findFirst({
                where: {
                    AND: [
                        { id: dto.playerId },
                        { OR: [{ workspaceId: null }, { workspaceId }] },
                    ],
                },
                select: { id: true },
            }),
            this.prisma.workspaceMember.findUnique({
                where: {
                    workspaceId_userId: {
                        workspaceId,
                        userId: dto.assignedToUserId,
                    },
                },
                include: {
                    user: { select: { isActive: true } },
                },
            }),
        ]);
        if (!player) {
            throw new NotFoundException(`Player "${dto.playerId}" not found.`);
        }
        if (!assigneeMembership || !assigneeMembership.user.isActive) {
            throw new BadRequestException(`Assigned user "${dto.assignedToUserId}" must be an active member of this workspace.`);
        }
        const created = await this.prisma.scoutingAssignment.create({
            data: {
                workspaceId,
                playerId: dto.playerId,
                assignedToUserId: dto.assignedToUserId,
                assignedByUserId,
                title: dto.title.trim(),
                notes: dto.notes?.trim() || null,
                priority: dto.priority,
                status: AssignmentStatus.PENDING,
                dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
            },
            include: {
                player: { select: PLAYER_SUMMARY_SELECT },
                assignedTo: { select: { id: true, fullName: true, email: true } },
                assignedBy: { select: { id: true, fullName: true, email: true } },
            },
        });
        await this.activityService?.record({
            workspaceId,
            actorUserId: assignedByUserId,
            actionType: 'ASSIGNMENT_CREATED',
            entityTitle: `${created.player.fullName} — ${created.title}`,
            entityLink: '/assignments',
            metadata: {
                assignmentId: created.id,
                playerId: created.playerId,
                assignedToUserId: created.assignedToUserId,
            },
        });
        return created;
    }
    async updateAssignmentStatus(workspaceMember, assignmentId, dto) {
        const { workspaceId, userId, role } = workspaceMember;
        const existing = await this.prisma.scoutingAssignment.findFirst({
            where: { id: assignmentId, workspaceId },
            select: { id: true, assignedToUserId: true, status: true },
        });
        if (!existing) {
            throw new NotFoundException(`Scouting assignment "${assignmentId}" not found in this workspace.`);
        }
        const canManageAny = role === WorkspaceRole.CLUB_ADMIN ||
            role === WorkspaceRole.SPORTING_DIRECTOR ||
            role === WorkspaceRole.HEAD_SCOUT;
        if (!canManageAny && existing.assignedToUserId !== userId) {
            throw new ForbiddenException('Only the assigned scout or scouting leadership can update this assignment status.');
        }
        await this.prisma.scoutingAssignment.updateMany({
            where: { id: assignmentId, workspaceId },
            data: { status: dto.status },
        });
        const updated = await this.prisma.scoutingAssignment.findFirst({
            where: { id: assignmentId, workspaceId },
            include: {
                player: { select: PLAYER_SUMMARY_SELECT },
                assignedTo: { select: { id: true, fullName: true, email: true } },
                assignedBy: { select: { id: true, fullName: true, email: true } },
            },
        });
        if (updated &&
            dto.status === AssignmentStatus.COMPLETED &&
            existing.status !== AssignmentStatus.COMPLETED) {
            await this.activityService?.record({
                workspaceId,
                actorUserId: userId,
                actionType: 'ASSIGNMENT_COMPLETED',
                entityTitle: `${updated.player.fullName} — ${updated.title}`,
                entityLink: '/assignments',
                metadata: {
                    assignmentId: updated.id,
                    playerId: updated.playerId,
                },
            });
        }
        return updated;
    }
    async getDashboardSummary(workspaceId) {
        const [totalGlobalPlayersTracked, shortlistedCount, shortlistListsCount, reportsCount, pendingReviewReportsCount, activeAssignmentsCount, pipelineStageGroups, shortlistRows, recentReports,] = await Promise.all([
            this.prisma.player.count({
                where: { OR: [{ workspaceId: null }, { workspaceId }] },
            }),
            this.prisma.shortlistPlayer.count({ where: { workspaceId } }),
            this.prisma.shortlist.count({ where: { workspaceId } }),
            this.prisma.scoutingReport.count({ where: { workspaceId } }),
            this.prisma.scoutingReport.count({
                where: { workspaceId, isApproved: false },
            }),
            this.prisma.scoutingAssignment.count({
                where: {
                    workspaceId,
                    status: {
                        in: [AssignmentStatus.PENDING, AssignmentStatus.IN_PROGRESS],
                    },
                },
            }),
            this.prisma.pipelineEntry.groupBy({
                by: ['stage'],
                where: { workspaceId },
                _count: { _all: true },
            }),
            this.prisma.shortlistPlayer.findMany({
                where: { workspaceId },
                include: {
                    shortlist: { select: { id: true, name: true } },
                    player: { select: PLAYER_SUMMARY_SELECT },
                },
                orderBy: { addedAt: 'desc' },
                take: 15,
            }),
            this.prisma.scoutingReport.findMany({
                where: { workspaceId },
                include: {
                    player: { select: PLAYER_SUMMARY_SELECT },
                    author: { select: { id: true, fullName: true } },
                },
                orderBy: { createdAt: 'desc' },
                take: 5,
            }),
        ]);
        const countByStage = new Map(pipelineStageGroups.map((row) => [row.stage, row._count._all]));
        const pipelineBreakdown = Object.values(PipelineStage).map((stage) => ({
            stage,
            count: countByStage.get(stage) ?? 0,
        }));
        const activePipelineCount = pipelineBreakdown.reduce((sum, item) => sum + item.count, 0);
        const sortedShortlistTargets = [...shortlistRows]
            .sort((a, b) => {
            const priDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
            if (priDiff !== 0)
                return priDiff;
            const aRating = a.player.seasonStats[0]?.scoutIqRating ?? 0;
            const bRating = b.player.seasonStats[0]?.scoutIqRating ?? 0;
            return bRating - aRating;
        })
            .slice(0, 5);
        return {
            workspaceId,
            metrics: {
                totalGlobalPlayersTracked,
                shortlistedCount,
                shortlistListsCount,
                reportsCount,
                pendingReviewReportsCount,
                activeAssignmentsCount,
                activePipelineCount,
            },
            pipelineBreakdown,
            topPriorityPlayers: sortedShortlistTargets.map((item) => ({
                shortlistId: item.shortlist.id,
                shortlistName: item.shortlist.name,
                priority: item.priority,
                notes: item.notes,
                player: item.player,
            })),
            recentReports: recentReports.map((report) => ({
                ...report,
                overallAssessment: report.summary,
            })),
        };
    }
    formatMatchLogRow(row) {
        return {
            id: row.id,
            workspaceId: row.workspaceId,
            playerId: row.playerId,
            scoutUserId: row.scoutUserId,
            opponent: row.opponent,
            competition: row.competition,
            matchDate: row.matchDate,
            venue: row.venue,
            scoutingMode: row.scoutingMode,
            minutesPlayed: row.minutesPlayed,
            startedMatch: row.startedMatch,
            matchRating: row.matchRating,
            tacticalNotes: row.tacticalNotes,
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
            player: {
                id: row.player.id,
                fullName: row.player.fullName,
                primaryPosition: row.player.primaryPosition,
                clubName: row.player.currentClub?.name ?? null,
                isSynthetic: row.player.isSynthetic,
            },
            scout: {
                id: row.scout.id,
                fullName: row.scout.fullName,
            },
        };
    }
    async listMatchLogs(workspaceId, query) {
        const rows = await this.prisma.matchScoutingLog.findMany({
            where: {
                workspaceId,
                ...(query.playerId ? { playerId: query.playerId } : {}),
            },
            include: {
                player: {
                    select: {
                        id: true,
                        fullName: true,
                        primaryPosition: true,
                        isSynthetic: true,
                        currentClub: {
                            select: { name: true },
                        },
                    },
                },
                scout: {
                    select: {
                        id: true,
                        fullName: true,
                    },
                },
            },
            orderBy: [{ matchDate: 'desc' }, { createdAt: 'desc' }],
        });
        return rows.map((row) => this.formatMatchLogRow(row));
    }
    async createMatchLog(workspaceId, scoutUserId, dto) {
        const player = await this.prisma.player.findFirst({
            where: {
                AND: [
                    { id: dto.playerId },
                    { OR: [{ workspaceId: null }, { workspaceId }] },
                ],
            },
            select: { id: true },
        });
        if (!player) {
            throw new NotFoundException(`Player "${dto.playerId}" not found.`);
        }
        const created = await this.prisma.matchScoutingLog.create({
            data: {
                workspaceId,
                playerId: dto.playerId,
                scoutUserId,
                opponent: dto.opponent.trim(),
                competition: dto.competition.trim(),
                matchDate: new Date(dto.matchDate),
                venue: dto.venue,
                scoutingMode: dto.scoutingMode,
                minutesPlayed: dto.minutesPlayed,
                startedMatch: dto.startedMatch,
                matchRating: dto.matchRating,
                tacticalNotes: dto.tacticalNotes.trim(),
            },
            include: {
                player: {
                    select: {
                        id: true,
                        fullName: true,
                        primaryPosition: true,
                        isSynthetic: true,
                        currentClub: {
                            select: { name: true },
                        },
                    },
                },
                scout: {
                    select: {
                        id: true,
                        fullName: true,
                    },
                },
            },
        });
        await this.activityService?.record({
            workspaceId,
            actorUserId: scoutUserId,
            actionType: 'MATCH_LOG_CREATED',
            entityTitle: `${created.player.fullName} vs ${created.opponent}`,
            entityLink: `/players/${created.playerId}`,
            metadata: {
                matchLogId: created.id,
                playerId: created.playerId,
                opponent: created.opponent,
                scoutingMode: created.scoutingMode,
                matchRating: created.matchRating,
            },
        });
        return this.formatMatchLogRow(created);
    }
    async deleteMatchLog(workspaceMember, matchLogId) {
        const { workspaceId, userId, role } = workspaceMember;
        const existing = await this.prisma.matchScoutingLog.findFirst({
            where: { id: matchLogId, workspaceId },
            select: { id: true, scoutUserId: true },
        });
        if (!existing) {
            throw new NotFoundException(`Match scouting log "${matchLogId}" not found in this workspace.`);
        }
        const canManageAny = role === WorkspaceRole.CLUB_ADMIN ||
            role === WorkspaceRole.SPORTING_DIRECTOR ||
            role === WorkspaceRole.HEAD_SCOUT;
        if (!canManageAny && existing.scoutUserId !== userId) {
            throw new ForbiddenException('Only the log author or scouting leadership can delete this match scouting log.');
        }
        await this.prisma.matchScoutingLog.deleteMany({
            where: { id: matchLogId, workspaceId },
        });
        return { deleted: true, id: matchLogId };
    }
    formatScorecardRow(row) {
        return {
            id: row.id,
            workspaceId: row.workspaceId,
            playerId: row.playerId,
            authorId: row.authorId,
            matchTitle: row.matchTitle,
            opponent: row.opponent,
            matchDate: row.matchDate,
            minutesObserved: row.minutesObserved,
            technicalRating: row.technicalRating,
            tacticalRating: row.tacticalRating,
            physicalRating: row.physicalRating,
            mentalRating: row.mentalRating,
            overallRating: row.overallRating,
            strengths: row.strengths,
            weaknesses: row.weaknesses,
            verdict: row.verdict,
            createdAt: row.createdAt,
            player: {
                id: row.player.id,
                fullName: row.player.fullName,
                primaryPosition: row.player.primaryPosition,
                clubName: row.player.currentClub?.name ?? null,
                isSynthetic: row.player.isSynthetic,
            },
            author: {
                id: row.author.id,
                fullName: row.author.fullName,
            },
        };
    }
    async listMatchScorecards(workspaceId, query) {
        const rows = await this.prisma.matchScorecard.findMany({
            where: {
                workspaceId,
                ...(query.playerId ? { playerId: query.playerId } : {}),
            },
            include: {
                player: {
                    select: {
                        id: true,
                        fullName: true,
                        primaryPosition: true,
                        isSynthetic: true,
                        currentClub: { select: { name: true } },
                    },
                },
                author: {
                    select: { id: true, fullName: true },
                },
            },
            orderBy: [{ matchDate: 'desc' }, { createdAt: 'desc' }],
        });
        return rows.map((row) => this.formatScorecardRow(row));
    }
    async createMatchScorecard(workspaceId, authorId, dto) {
        const player = await this.prisma.player.findFirst({
            where: {
                AND: [
                    { id: dto.playerId },
                    { OR: [{ workspaceId: null }, { workspaceId }] },
                ],
            },
            select: { id: true },
        });
        if (!player) {
            throw new NotFoundException(`Player "${dto.playerId}" not found.`);
        }
        const computedOverall = dto.overallRating !== undefined
            ? dto.overallRating
            : Math.round(((dto.technicalRating +
                dto.tacticalRating +
                dto.physicalRating +
                dto.mentalRating) /
                4) *
                10) / 10;
        const created = await this.prisma.matchScorecard.create({
            data: {
                workspaceId,
                playerId: dto.playerId,
                authorId,
                matchTitle: dto.matchTitle.trim(),
                opponent: dto.opponent.trim(),
                matchDate: new Date(dto.matchDate),
                minutesObserved: dto.minutesObserved,
                technicalRating: dto.technicalRating,
                tacticalRating: dto.tacticalRating,
                physicalRating: dto.physicalRating,
                mentalRating: dto.mentalRating,
                overallRating: computedOverall,
                strengths: dto.strengths.trim(),
                weaknesses: dto.weaknesses.trim(),
                verdict: dto.verdict,
            },
            include: {
                player: {
                    select: {
                        id: true,
                        fullName: true,
                        primaryPosition: true,
                        isSynthetic: true,
                        currentClub: { select: { name: true } },
                    },
                },
                author: {
                    select: { id: true, fullName: true },
                },
            },
        });
        await this.activityService?.record({
            workspaceId,
            actorUserId: authorId,
            actionType: 'SCORECARD_CREATED',
            entityTitle: `${created.player.fullName} — ${created.matchTitle}`,
            entityLink: `/players/${created.playerId}`,
            metadata: {
                scorecardId: created.id,
                playerId: created.playerId,
                verdict: created.verdict,
                overallRating: created.overallRating,
            },
        });
        return this.formatScorecardRow(created);
    }
    normalizeSlots(rawSlots) {
        const clean = {};
        for (const [slotKey, entry] of Object.entries(rawSlots ?? {})) {
            const normalizedKey = slotKey.trim().toUpperCase();
            if (!normalizedKey || !entry || typeof entry !== 'object') {
                continue;
            }
            const primaryPlayerId = typeof entry.primaryPlayerId === 'string' &&
                entry.primaryPlayerId.trim()
                ? entry.primaryPlayerId.trim()
                : null;
            const backupPlayerId = typeof entry.backupPlayerId === 'string' &&
                entry.backupPlayerId.trim()
                ? entry.backupPlayerId.trim()
                : null;
            if (primaryPlayerId || backupPlayerId) {
                clean[normalizedKey] = { primaryPlayerId, backupPlayerId };
            }
        }
        return clean;
    }
    async hydrateLineups(workspaceId, lineups) {
        const playerIds = new Set();
        const parsedLineups = lineups.map((lineup) => {
            const normalized = this.normalizeSlots((lineup.slots ?? {}));
            for (const assignment of Object.values(normalized)) {
                if (assignment.primaryPlayerId) {
                    playerIds.add(assignment.primaryPlayerId);
                }
                if (assignment.backupPlayerId) {
                    playerIds.add(assignment.backupPlayerId);
                }
            }
            return { lineup, normalized };
        });
        const referencedIds = Array.from(playerIds);
        const playerMap = new Map();
        if (referencedIds.length > 0) {
            const visiblePlayers = await this.prisma.player.findMany({
                where: {
                    AND: [
                        { id: { in: referencedIds } },
                        { OR: [{ workspaceId: null }, { workspaceId }] },
                    ],
                },
                select: {
                    id: true,
                    fullName: true,
                    primaryPosition: true,
                    marketValueEur: true,
                    contractExpiresAt: true,
                    isSynthetic: true,
                    currentClub: { select: { name: true } },
                    seasonStats: {
                        select: { scoutIqRating: true },
                        orderBy: [
                            { season: { startYear: 'desc' } },
                            { updatedAt: 'desc' },
                        ],
                        take: 1,
                    },
                },
            });
            for (const p of visiblePlayers) {
                playerMap.set(p.id, {
                    id: p.id,
                    fullName: p.fullName,
                    primaryPosition: p.primaryPosition,
                    clubName: p.currentClub?.name ?? null,
                    marketValueEur: p.marketValueEur,
                    scoutIqRating: p.seasonStats[0]?.scoutIqRating ?? null,
                    contractExpiresAt: p.contractExpiresAt,
                    isSynthetic: p.isSynthetic,
                });
            }
        }
        return parsedLineups.map(({ lineup, normalized }) => {
            const hydratedSlots = {};
            for (const [slotKey, val] of Object.entries(normalized)) {
                hydratedSlots[slotKey] = {
                    primaryPlayerId: val.primaryPlayerId,
                    backupPlayerId: val.backupPlayerId,
                    primaryPlayer: val.primaryPlayerId
                        ? (playerMap.get(val.primaryPlayerId) ?? null)
                        : null,
                    backupPlayer: val.backupPlayerId
                        ? (playerMap.get(val.backupPlayerId) ?? null)
                        : null,
                };
            }
            return {
                id: lineup.id,
                workspaceId: lineup.workspaceId,
                name: lineup.name,
                formation: lineup.formation,
                slots: hydratedSlots,
                createdBy: lineup.createdBy,
                createdAt: lineup.createdAt,
                updatedAt: lineup.updatedAt,
            };
        });
    }
    async listTacticalLineups(workspaceId) {
        const lineups = await this.prisma.tacticalLineup.findMany({
            where: { workspaceId },
            include: {
                createdBy: { select: { id: true, fullName: true } },
            },
            orderBy: [{ updatedAt: 'desc' }],
        });
        return this.hydrateLineups(workspaceId, lineups);
    }
    async saveTacticalLineup(workspaceId, userId, dto) {
        const normalizedSlots = this.normalizeSlots(dto.slots);
        const referencedIds = Array.from(new Set(Object.values(normalizedSlots).flatMap((slot) => [slot.primaryPlayerId, slot.backupPlayerId].filter((id) => Boolean(id)))));
        if (referencedIds.length > 0) {
            const accessibleCount = await this.prisma.player.count({
                where: {
                    AND: [
                        { id: { in: referencedIds } },
                        { OR: [{ workspaceId: null }, { workspaceId }] },
                    ],
                },
            });
            if (accessibleCount !== referencedIds.length) {
                throw new NotFoundException('One or more assigned players were not found in this workspace catalog.');
            }
        }
        let saved;
        if (dto.id?.trim()) {
            const existing = await this.prisma.tacticalLineup.findFirst({
                where: { id: dto.id.trim(), workspaceId },
                select: { id: true },
            });
            if (!existing) {
                throw new NotFoundException(`Tactical lineup "${dto.id}" not found in this workspace.`);
            }
            saved = await this.prisma.tacticalLineup.update({
                where: { id: existing.id },
                data: {
                    name: dto.name.trim(),
                    formation: dto.formation,
                    slots: normalizedSlots,
                },
                include: {
                    createdBy: { select: { id: true, fullName: true } },
                },
            });
        }
        else {
            saved = await this.prisma.tacticalLineup.create({
                data: {
                    workspaceId,
                    createdById: userId,
                    name: dto.name.trim(),
                    formation: dto.formation,
                    slots: normalizedSlots,
                },
                include: {
                    createdBy: { select: { id: true, fullName: true } },
                },
            });
        }
        await this.activityService?.record({
            workspaceId,
            actorUserId: userId,
            actionType: 'LINEUP_SAVED',
            entityTitle: `${saved.name} (${saved.formation})`,
            entityLink: '/lineup',
            metadata: {
                lineupId: saved.id,
                formation: saved.formation,
            },
        });
        const [hydrated] = await this.hydrateLineups(workspaceId, [saved]);
        return hydrated;
    }
};
ScoutingService = __decorate([
    Injectable(),
    __param(1, Optional()),
    __param(2, Optional()),
    __metadata("design:paramtypes", [PrismaService,
        SubscriptionEnforcementService,
        ActivityService])
], ScoutingService);
export { ScoutingService };
//# sourceMappingURL=scouting.service.js.map