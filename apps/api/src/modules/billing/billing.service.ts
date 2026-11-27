import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { SubscriptionStatus, UsageMetricType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ActivityService } from '../workspaces/activity.service.js';
import type { SubscribePlanDto } from './dto/subscribe-plan.dto.js';
import {
  getAnnualPeriodKey,
  getMonthlyPeriodKey,
  resolvePlanLimits,
} from './subscription-enforcement.service.js';

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional()
    private readonly activityService?: ActivityService,
  ) {}

  async listPlans() {
    return this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getWorkspaceBilling(workspaceId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { workspaceId },
      include: { plan: true },
    });

    if (!subscription) {
      throw new NotFoundException(
        `No subscription found for workspace "${workspaceId}".`,
      );
    }

    const monthly = getMonthlyPeriodKey();
    const annual = getAnnualPeriodKey();
    const limits = resolvePlanLimits(
      subscription.plan.limits,
      subscription.plan.code,
      subscription.status,
    );

    const [
      aiUsageRow,
      reportUsageRow,
      exportUsageRow,
      shortlistCount,
      shortlistPlayerCount,
      memberCount,
      privatePlayerCount,
    ] = await Promise.all([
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

  async subscribeWorkspace(
    workspaceId: string,
    dto: SubscribePlanDto,
    actorUserId?: string,
  ) {
    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { code: dto.planCode },
    });

    if (!plan || !plan.isActive) {
      throw new NotFoundException(
        `Subscription plan "${dto.planCode}" is unavailable.`,
      );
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
}
