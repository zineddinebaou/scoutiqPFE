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
import { SubscriptionStatus, UsageMetricType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ActivityService } from '../workspaces/activity.service.js';
import { getAnnualPeriodKey, getMonthlyPeriodKey, resolvePlanLimits, } from './subscription-enforcement.service.js';
let BillingService = class BillingService {
    prisma;
    activityService;
    constructor(prisma, activityService) {
        this.prisma = prisma;
        this.activityService = activityService;
    }
    async listPlans() {
        return this.prisma.subscriptionPlan.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
        });
    }
    async getWorkspaceBilling(workspaceId) {
        const subscription = await this.prisma.subscription.findUnique({
            where: { workspaceId },
            include: { plan: true },
        });
        if (!subscription) {
            throw new NotFoundException(`No subscription found for workspace "${workspaceId}".`);
        }
        const monthly = getMonthlyPeriodKey();
        const annual = getAnnualPeriodKey();
        const limits = resolvePlanLimits(subscription.plan.limits, subscription.plan.code, subscription.status);
        const [aiUsageRow, reportUsageRow, exportUsageRow, shortlistCount, shortlistPlayerCount, memberCount, privatePlayerCount,] = await Promise.all([
            this.prisma.subscriptionUsage.findUnique({
                where: {
                    subscriptionId_metricType_periodKey: {
                        subscriptionId: subscription.id,
                        metricType: UsageMetricType.AI_REQUEST,
                        periodKey: monthly.periodKey,
                    },
                },
                select: { usedCount: true },
            }),
            this.prisma.subscriptionUsage.findUnique({
                where: {
                    subscriptionId_metricType_periodKey: {
                        subscriptionId: subscription.id,
                        metricType: UsageMetricType.SCOUTING_REPORT,
                        periodKey: annual.periodKey,
                    },
                },
                select: { usedCount: true },
            }),
            this.prisma.subscriptionUsage.findUnique({
                where: {
                    subscriptionId_metricType_periodKey: {
                        subscriptionId: subscription.id,
                        metricType: UsageMetricType.DATA_EXPORT,
                        periodKey: annual.periodKey,
                    },
                },
                select: { usedCount: true },
            }),
            this.prisma.shortlist.count({ where: { workspaceId } }),
            this.prisma.shortlistPlayer.count({ where: { workspaceId } }),
            this.prisma.workspaceMember.count({ where: { workspaceId } }),
            this.prisma.player.count({ where: { workspaceId } }),
        ]);
        return {
            subscription: {
                id: subscription.id,
                workspaceId: subscription.workspaceId,
                status: subscription.status,
                startDate: subscription.startDate,
                renewalDate: subscription.renewalDate,
                expiresAt: subscription.expiresAt,
                paymentStatus: subscription.paymentStatus,
                externalRef: subscription.externalRef,
            },
            plan: subscription.plan,
            usage: {
                aiRequests: {
                    used: aiUsageRow?.usedCount ?? 0,
                    limit: limits.maxAiRequestsPerMonth,
                    resetsAt: monthly.resetsAt,
                },
                scoutingReports: {
                    used: reportUsageRow?.usedCount ?? 0,
                    limit: limits.maxReportsPerYear,
                    resetsAt: annual.resetsAt,
                },
                dataExports: {
                    used: exportUsageRow?.usedCount ?? 0,
                    limit: limits.maxExportsPerYear,
                    resetsAt: annual.resetsAt,
                },
                shortlists: {
                    used: shortlistCount,
                    limit: limits.maxShortlists,
                },
                shortlistPlayers: {
                    used: shortlistPlayerCount,
                    limit: limits.maxShortlistPlayers,
                },
                members: {
                    used: memberCount,
                    limit: limits.maxMembers,
                },
                privatePlayers: {
                    used: privatePlayerCount,
                    limit: limits.maxPrivatePlayers,
                },
            },
            limits,
        };
    }
    async subscribeWorkspace(workspaceId, dto, actorUserId) {
        const plan = await this.prisma.subscriptionPlan.findUnique({
            where: { code: dto.planCode },
        });
        if (!plan || !plan.isActive) {
            throw new NotFoundException(`Subscription plan "${dto.planCode}" is unavailable.`);
        }
        const now = new Date();
        const oneYearLater = new Date(now);
        oneYearLater.setUTCFullYear(oneYearLater.getUTCFullYear() + 1);
        await this.prisma.subscription.upsert({
            where: { workspaceId },
            update: {
                planId: plan.id,
                status: SubscriptionStatus.ACTIVE,
                startDate: now,
                renewalDate: oneYearLater,
                expiresAt: oneYearLater,
                paymentStatus: 'PAID',
                externalRef: `ANNUAL-${workspaceId}-${now.getTime()}`,
            },
            create: {
                workspaceId,
                planId: plan.id,
                status: SubscriptionStatus.ACTIVE,
                startDate: now,
                renewalDate: oneYearLater,
                expiresAt: oneYearLater,
                paymentStatus: 'PAID',
                externalRef: `ANNUAL-${workspaceId}-${now.getTime()}`,
            },
        });
        await this.activityService?.record({
            workspaceId,
            actorUserId,
            actionType: 'SUBSCRIPTION_UPDATED',
            entityTitle: plan.name,
            entityLink: '/billing',
            metadata: {
                planCode: plan.code,
                planName: plan.name,
            },
        });
        return this.getWorkspaceBilling(workspaceId);
    }
};
BillingService = __decorate([
    Injectable(),
    __param(1, Optional()),
    __metadata("design:paramtypes", [PrismaService,
        ActivityService])
], BillingService);
export { BillingService };
//# sourceMappingURL=billing.service.js.map