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
import { randomBytes } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, NotFoundException, Optional, } from '@nestjs/common';
import { SubscriptionStatus, UsageMetricType, WorkspaceRole } from '@prisma/client';
import bcrypt from 'bcrypt';
import { isWithinTrialWindow, PLAN_LIMITS, toCanonicalPlanTier, } from '../../common/constants/plan-limits.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { getMonthlyPeriodKey, resolvePlanLimits, SubscriptionEnforcementService, } from '../billing/subscription-enforcement.service.js';
import { ActivityService } from './activity.service.js';
const BCRYPT_SALT_ROUNDS = 12;
let WorkspacesService = class WorkspacesService {
    prisma;
    subscriptionEnforcement;
    activityService;
    constructor(prisma, subscriptionEnforcement, activityService) {
        this.prisma = prisma;
        this.subscriptionEnforcement = subscriptionEnforcement;
        this.activityService = activityService;
    }
    async listMembers(workspaceId) {
        const [members, subscription] = await Promise.all([
            this.prisma.workspaceMember.findMany({
                where: { workspaceId },
                include: {
                    user: {
                        select: {
                            id: true,
                            fullName: true,
                            email: true,
                            isActive: true,
                        },
                    },
                },
                orderBy: [{ createdAt: 'asc' }],
            }),
            this.prisma.subscription.findUnique({
                where: { workspaceId },
                include: {
                    plan: {
                        select: { limits: true },
                    },
                },
            }),
        ]);
        const maxMembers = subscription
            ? resolvePlanLimits(subscription.plan.limits).maxMembers
            : 0;
        return {
            members: members.map((member) => ({
                id: member.id,
                userId: member.user.id,
                fullName: member.user.fullName,
                email: member.user.email,
                role: member.role,
                isActive: member.user.isActive,
                joinedAt: member.createdAt,
            })),
            currentMembers: members.length,
            maxMembers,
        };
    }
    async addMember(workspaceId, dto, actorUserId) {
        await this.subscriptionEnforcement.assertMemberCapacity(workspaceId);
        const normalizedEmail = dto.email.trim().toLowerCase();
        const existingUser = await this.prisma.user.findUnique({
            where: { email: normalizedEmail },
            select: {
                id: true,
                fullName: true,
                email: true,
                isActive: true,
            },
        });
        if (existingUser) {
            const existingMembership = await this.prisma.workspaceMember.findUnique({
                where: {
                    workspaceId_userId: {
                        workspaceId,
                        userId: existingUser.id,
                    },
                },
                select: { id: true },
            });
            if (existingMembership) {
                throw new ConflictException('This user is already a member of the workspace.');
            }
            const member = await this.prisma.workspaceMember.create({
                data: {
                    workspaceId,
                    userId: existingUser.id,
                    role: dto.role,
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            fullName: true,
                            email: true,
                            isActive: true,
                        },
                    },
                },
            });
            const result = {
                id: member.id,
                userId: member.user.id,
                fullName: member.user.fullName,
                email: member.user.email,
                role: member.role,
                isActive: member.user.isActive,
                joinedAt: member.createdAt,
                createdNewAccount: false,
            };
            await this.activityService?.record({
                workspaceId,
                actorUserId,
                actionType: 'MEMBER_ADDED',
                entityTitle: result.fullName,
                entityLink: '/team',
                metadata: {
                    memberId: result.id,
                    role: result.role,
                },
            });
            return result;
        }
        const rawPassword = dto.temporaryPassword ?? randomBytes(16).toString('hex');
        const passwordHash = await bcrypt.hash(rawPassword, BCRYPT_SALT_ROUNDS);
        const createdMember = await this.prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    email: normalizedEmail,
                    fullName: dto.fullName.trim(),
                    passwordHash,
                    preferredLocale: 'en',
                    isActive: true,
                },
                select: {
                    id: true,
                    fullName: true,
                    email: true,
                    isActive: true,
                },
            });
            const membership = await tx.workspaceMember.create({
                data: {
                    workspaceId,
                    userId: user.id,
                    role: dto.role,
                },
            });
            return {
                id: membership.id,
                userId: user.id,
                fullName: user.fullName,
                email: user.email,
                role: membership.role,
                isActive: user.isActive,
                joinedAt: membership.createdAt,
                createdNewAccount: true,
            };
        });
        await this.activityService?.record({
            workspaceId,
            actorUserId,
            actionType: 'MEMBER_ADDED',
            entityTitle: createdMember.fullName,
            entityLink: '/team',
            metadata: {
                memberId: createdMember.id,
                role: createdMember.role,
            },
        });
        return createdMember;
    }
    async updateMemberRole(workspaceId, memberId, dto) {
        const member = await this.prisma.workspaceMember.findFirst({
            where: { id: memberId, workspaceId },
            select: { id: true, role: true },
        });
        if (!member) {
            throw new NotFoundException(`Workspace member "${memberId}" not found in this workspace.`);
        }
        if (member.role === WorkspaceRole.CLUB_ADMIN &&
            dto.role !== WorkspaceRole.CLUB_ADMIN) {
            const adminCount = await this.prisma.workspaceMember.count({
                where: { workspaceId, role: WorkspaceRole.CLUB_ADMIN },
            });
            if (adminCount <= 1) {
                throw new BadRequestException('Cannot demote the last Club Admin of this workspace.');
            }
        }
        await this.prisma.workspaceMember.updateMany({
            where: { id: memberId, workspaceId },
            data: { role: dto.role },
        });
        const updated = await this.prisma.workspaceMember.findFirst({
            where: { id: memberId, workspaceId },
            include: {
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        email: true,
                        isActive: true,
                    },
                },
            },
        });
        if (!updated) {
            throw new NotFoundException(`Workspace member "${memberId}" not found in this workspace.`);
        }
        return {
            id: updated.id,
            userId: updated.user.id,
            fullName: updated.user.fullName,
            email: updated.user.email,
            role: updated.role,
            isActive: updated.user.isActive,
            joinedAt: updated.createdAt,
        };
    }
    async removeMember(workspaceId, memberId) {
        const member = await this.prisma.workspaceMember.findFirst({
            where: { id: memberId, workspaceId },
            select: { id: true, role: true },
        });
        if (!member) {
            throw new NotFoundException(`Workspace member "${memberId}" not found in this workspace.`);
        }
        if (member.role === WorkspaceRole.CLUB_ADMIN) {
            const adminCount = await this.prisma.workspaceMember.count({
                where: { workspaceId, role: WorkspaceRole.CLUB_ADMIN },
            });
            if (adminCount <= 1) {
                throw new BadRequestException('Cannot remove the last Club Admin from this workspace.');
            }
        }
        await this.prisma.workspaceMember.deleteMany({
            where: { id: memberId, workspaceId },
        });
        return { deleted: true, memberId };
    }
    async updateCurrentWorkspace(workspaceId, dto, actorUserId) {
        const updateData = {};
        if (dto.name !== undefined) {
            const trimmedName = dto.name.trim();
            if (trimmedName.length < 2) {
                throw new BadRequestException('Club workspace name must be at least 2 characters.');
            }
            updateData.name = trimmedName;
        }
        if (dto.country !== undefined) {
            updateData.country =
                dto.country === null ? null : dto.country.trim() || null;
        }
        if (dto.league !== undefined) {
            updateData.league =
                dto.league === null ? null : dto.league.trim() || null;
        }
        if (Object.keys(updateData).length === 0) {
            throw new BadRequestException('Provide at least one workspace field (name, country, or league) to update.');
        }
        const updated = await this.prisma.workspace.update({
            where: { id: workspaceId },
            data: updateData,
            select: {
                id: true,
                name: true,
                slug: true,
                country: true,
                league: true,
                isSynthetic: true,
                updatedAt: true,
            },
        });
        await this.activityService?.record({
            workspaceId,
            actorUserId,
            actionType: 'WORKSPACE_UPDATED',
            entityTitle: updated.name,
            entityLink: '/settings',
            metadata: {
                country: updated.country,
                league: updated.league,
            },
        });
        return updated;
    }
    async getCurrentUsage(workspaceId) {
        const monthly = getMonthlyPeriodKey();
        const [subscription, membersUsed, privatePlayersUsed, shortlistsUsed] = await Promise.all([
            this.prisma.subscription.findUnique({
                where: { workspaceId },
                include: {
                    plan: {
                        select: {
                            code: true,
                            name: true,
                            annualPriceEur: true,
                            currency: true,
                            limits: true,
                        },
                    },
                },
            }),
            this.prisma.workspaceMember.count({ where: { workspaceId } }),
            this.prisma.player.count({ where: { workspaceId } }),
            this.prisma.shortlist.count({ where: { workspaceId } }),
        ]);
        if (!subscription) {
            const starter = PLAN_LIMITS.STARTER;
            return {
                workspaceId,
                plan: {
                    code: null,
                    canonicalTier: 'STARTER',
                    name: 'Starter',
                    annualPriceEur: null,
                    currency: 'EUR',
                },
                subscription: {
                    status: SubscriptionStatus.PENDING,
                    isTrial: false,
                    expiresAt: null,
                    renewalDate: null,
                },
                limits: starter,
                usage: {
                    membersUsed,
                    privatePlayersUsed,
                    shortlistsUsed,
                    aiQueriesUsedThisMonth: 0,
                    aiQuotaResetsAt: monthly.resetsAt,
                    canExportPdf: false,
                },
            };
        }
        const aiUsageRow = await this.prisma.subscriptionUsage.findUnique({
            where: {
                subscriptionId_metricType_periodKey: {
                    subscriptionId: subscription.id,
                    metricType: UsageMetricType.AI_REQUEST,
                    periodKey: monthly.periodKey,
                },
            },
            select: { usedCount: true },
        });
        const limits = resolvePlanLimits(subscription.plan.limits, subscription.plan.code, subscription.status);
        const isTrial = isWithinTrialWindow(subscription.status, subscription.startDate, subscription.expiresAt);
        const isEntitled = subscription.status === SubscriptionStatus.ACTIVE || isTrial;
        const effectiveCanExportPdf = isEntitled && limits.canExportPdf;
        return {
            workspaceId,
            plan: {
                code: subscription.plan.code,
                canonicalTier: toCanonicalPlanTier(subscription.plan.code),
                name: subscription.plan.name,
                annualPriceEur: subscription.plan.annualPriceEur,
                currency: subscription.plan.currency,
            },
            subscription: {
                status: subscription.status,
                isTrial,
                expiresAt: subscription.expiresAt,
                renewalDate: subscription.renewalDate,
            },
            limits: {
                maxMembers: limits.maxMembers,
                maxPrivatePlayers: limits.maxPrivatePlayers,
                maxShortlists: limits.maxShortlists,
                maxComparePlayers: limits.maxComparePlayers,
                monthlyAiQueries: limits.maxAiRequestsPerMonth,
                canExportPdf: effectiveCanExportPdf,
            },
            usage: {
                membersUsed,
                privatePlayersUsed,
                shortlistsUsed,
                aiQueriesUsedThisMonth: aiUsageRow?.usedCount ?? 0,
                aiQuotaResetsAt: monthly.resetsAt,
                canExportPdf: effectiveCanExportPdf,
            },
        };
    }
};
WorkspacesService = __decorate([
    Injectable(),
    __param(2, Optional()),
    __metadata("design:paramtypes", [PrismaService,
        SubscriptionEnforcementService,
        ActivityService])
], WorkspacesService);
export { WorkspacesService };
//# sourceMappingURL=workspaces.service.js.map