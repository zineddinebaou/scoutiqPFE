import { ForbiddenException, Injectable, Optional } from '@nestjs/common';
import { SubscriptionStatus, UsageMetricType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ActivityService } from '../workspaces/activity.service.js';

export interface PlanLimitsJson {
  maxMembers?: number | null;
  maxUsers?: number | null;
  maxShortlists?: number | null;
  maxShortlistPlayers?: number | null;
  maxPipelineEntries?: number | null;
  maxReportsPerYear?: number | null;
  maxAnnualReports?: number | null;
  maxAiRequestsPerMonth?: number | null;
  maxMonthlyAiRequests?: number | null;
  maxExportsPerYear?: number | null;
  maxAnnualDataExports?: number | null;
  maxComparePlayers?: number | null;
}

export function getMonthlyPeriodKey(now = new Date()): {
  periodKey: string;
  resetsAt: string;
} {
  const year = now.getUTCFullYear();
  const monthIndex = now.getUTCMonth();
  const month = String(monthIndex + 1).padStart(2, '0');
  const nextMonth = new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0, 0));
  return {
    periodKey: `${year}-${month}`,
    resetsAt: nextMonth.toISOString(),
  };
}

export function getAnnualPeriodKey(now = new Date()): {
  periodKey: string;
  resetsAt: string;
} {
  const year = now.getUTCFullYear();
  const nextYear = new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0, 0));
  return {
    periodKey: String(year),
    resetsAt: nextYear.toISOString(),
  };
}

export function resolvePlanLimits(raw: unknown): {
  maxMembers: number | null;
  maxShortlists: number | null;
  maxShortlistPlayers: number | null;
  maxReportsPerYear: number | null;
  maxAiRequestsPerMonth: number | null;
  maxExportsPerYear: number | null;
} {
  const limits = (raw ?? {}) as PlanLimitsJson;
  const toNullableNum = (
    primary: number | null | undefined,
    fallback?: number | null,
  ): number | null => {
    if (primary === null) return null;
    if (typeof primary === 'number') return primary;
    if (fallback === null) return null;
    if (typeof fallback === 'number') return fallback;
    return null;
  };

  return {
    maxMembers: toNullableNum(limits.maxMembers, limits.maxUsers),
    maxShortlists: toNullableNum(limits.maxShortlists),
    maxShortlistPlayers: toNullableNum(limits.maxShortlistPlayers),
    maxReportsPerYear: toNullableNum(
      limits.maxReportsPerYear,
      limits.maxAnnualReports,
    ),
    maxAiRequestsPerMonth: toNullableNum(
      limits.maxAiRequestsPerMonth,
      limits.maxMonthlyAiRequests,
    ),
    maxExportsPerYear: toNullableNum(
      limits.maxExportsPerYear,
      limits.maxAnnualDataExports,
    ),
  };
}

@Injectable()
export class SubscriptionEnforcementService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional()
    private readonly activityService?: ActivityService,
  ) {}

  private async getActiveSubscriptionOrThrow(workspaceId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { workspaceId },
      include: { plan: true },
    });

    if (!subscription) {
      throw new ForbiddenException({
        code: 'SUBSCRIPTION_REQUIRED',
        message:
          'An active annual ScoutIQ subscription is required for this club workspace.',
      });
    }

    const now = new Date();
    if (
      subscription.status !== SubscriptionStatus.ACTIVE ||
      subscription.expiresAt <= now
    ) {
      throw new ForbiddenException({
        code: 'SUBSCRIPTION_INACTIVE',
        status: subscription.status,
        expiresAt: subscription.expiresAt.toISOString(),
        message: `Workspace subscription is currently ${subscription.status}. Renew or activate a plan to continue.`,
      });
    }

    return subscription;
  }

  private throwLimitReached(params: {
    metric: string;
    currentUsage: number;
    limit: number;
    resetsAt: string | null;
    planName: string;
  }): never {
    throw new ForbiddenException({
      code: 'SUBSCRIPTION_LIMIT_REACHED',
      metric: params.metric,
      currentUsage: params.currentUsage,
      limit: params.limit,
      resetsAt: params.resetsAt,
      message: `Your ${params.planName} plan limit of ${params.limit} for ${params.metric} has been reached (${params.currentUsage}/${params.limit}).`,
    });
  }

  async assertAndRecordAiUsage(workspaceId: string): Promise<void> {
    const subscription = await this.getActiveSubscriptionOrThrow(workspaceId);
    const limits = resolvePlanLimits(subscription.plan.limits);
    const { periodKey, resetsAt } = getMonthlyPeriodKey();

    const existing = await this.prisma.subscriptionUsage.findUnique({
      where: {
        subscriptionId_metricType_periodKey: {
          subscriptionId: subscription.id,
          metricType: UsageMetricType.AI_REQUEST,
          periodKey,
        },
      },
      select: { usedCount: true },
    });

    const currentUsage = existing?.usedCount ?? 0;
    if (
      limits.maxAiRequestsPerMonth !== null &&
      currentUsage >= limits.maxAiRequestsPerMonth
    ) {
      this.throwLimitReached({
        metric: UsageMetricType.AI_REQUEST,
        currentUsage,
        limit: limits.maxAiRequestsPerMonth,
        resetsAt,
        planName: subscription.plan.name,
      });
    }

    await this.prisma.subscriptionUsage.upsert({
      where: {
        subscriptionId_metricType_periodKey: {
          subscriptionId: subscription.id,
          metricType: UsageMetricType.AI_REQUEST,
          periodKey,
        },
      },
      create: {
        subscriptionId: subscription.id,
        metricType: UsageMetricType.AI_REQUEST,
        periodKey,
        usedCount: 1,
      },
      update: {
        usedCount: { increment: 1 },
      },
    });
  }

  async assertAndRecordReportUsage(workspaceId: string): Promise<void> {
    const subscription = await this.getActiveSubscriptionOrThrow(workspaceId);
    const limits = resolvePlanLimits(subscription.plan.limits);
    const { periodKey, resetsAt } = getAnnualPeriodKey();

    const existing = await this.prisma.subscriptionUsage.findUnique({
      where: {
        subscriptionId_metricType_periodKey: {
          subscriptionId: subscription.id,
          metricType: UsageMetricType.SCOUTING_REPORT,
          periodKey,
        },
      },
      select: { usedCount: true },
    });

    const currentUsage = existing?.usedCount ?? 0;
    if (
      limits.maxReportsPerYear !== null &&
      currentUsage >= limits.maxReportsPerYear
    ) {
      this.throwLimitReached({
        metric: UsageMetricType.SCOUTING_REPORT,
        currentUsage,
        limit: limits.maxReportsPerYear,
        resetsAt,
        planName: subscription.plan.name,
      });
    }

    await this.prisma.subscriptionUsage.upsert({
      where: {
        subscriptionId_metricType_periodKey: {
          subscriptionId: subscription.id,
          metricType: UsageMetricType.SCOUTING_REPORT,
          periodKey,
        },
      },
      create: {
        subscriptionId: subscription.id,
        metricType: UsageMetricType.SCOUTING_REPORT,
        periodKey,
        usedCount: 1,
      },
      update: {
        usedCount: { increment: 1 },
      },
    });
  }

  async assertShortlistCapacity(workspaceId: string): Promise<void> {
    const subscription = await this.getActiveSubscriptionOrThrow(workspaceId);
    const limits = resolvePlanLimits(subscription.plan.limits);
    if (limits.maxShortlists === null) return;

    const currentUsage = await this.prisma.shortlist.count({
      where: { workspaceId },
    });

    if (currentUsage >= limits.maxShortlists) {
      this.throwLimitReached({
        metric: 'SHORTLISTS',
        currentUsage,
        limit: limits.maxShortlists,
        resetsAt: null,
        planName: subscription.plan.name,
      });
    }
  }

  async assertShortlistPlayerCapacity(workspaceId: string): Promise<void> {
    const subscription = await this.getActiveSubscriptionOrThrow(workspaceId);
    const limits = resolvePlanLimits(subscription.plan.limits);
    if (limits.maxShortlistPlayers === null) return;

    const currentUsage = await this.prisma.shortlistPlayer.count({
      where: { workspaceId },
    });

    if (currentUsage >= limits.maxShortlistPlayers) {
      this.throwLimitReached({
        metric: 'SHORTLIST_PLAYERS',
        currentUsage,
        limit: limits.maxShortlistPlayers,
        resetsAt: null,
        planName: subscription.plan.name,
      });
    }
  }

  async assertMemberCapacity(workspaceId: string): Promise<void> {
    const subscription = await this.getActiveSubscriptionOrThrow(workspaceId);
    const limits = resolvePlanLimits(subscription.plan.limits);
    if (limits.maxMembers === null) return;

    const currentUsage = await this.prisma.workspaceMember.count({
      where: { workspaceId },
    });

    if (currentUsage >= limits.maxMembers) {
      this.throwLimitReached({
        metric: 'WORKSPACE_MEMBERS',
        currentUsage,
        limit: limits.maxMembers,
        resetsAt: null,
        planName: subscription.plan.name,
      });
    }
  }

  async assertAndRecordExportUsage(
    workspaceId: string,
    context?: {
      actorUserId?: string;
      entityTitle?: string;
      entityLink?: string;
      format?: 'PDF' | 'CSV';
    },
  ): Promise<void> {
    const subscription = await this.getActiveSubscriptionOrThrow(workspaceId);
    const limits = resolvePlanLimits(subscription.plan.limits);
    const { periodKey, resetsAt } = getAnnualPeriodKey();

    const existing = await this.prisma.subscriptionUsage.findUnique({
      where: {
        subscriptionId_metricType_periodKey: {
          subscriptionId: subscription.id,
          metricType: UsageMetricType.DATA_EXPORT,
          periodKey,
        },
      },
      select: { usedCount: true },
    });

    const currentUsage = existing?.usedCount ?? 0;
    if (
      limits.maxExportsPerYear !== null &&
      currentUsage >= limits.maxExportsPerYear
    ) {
      this.throwLimitReached({
        metric: UsageMetricType.DATA_EXPORT,
        currentUsage,
        limit: limits.maxExportsPerYear,
        resetsAt,
        planName: subscription.plan.name,
      });
    }

    await this.prisma.subscriptionUsage.upsert({
      where: {
        subscriptionId_metricType_periodKey: {
          subscriptionId: subscription.id,
          metricType: UsageMetricType.DATA_EXPORT,
          periodKey,
        },
      },
      create: {
        subscriptionId: subscription.id,
        metricType: UsageMetricType.DATA_EXPORT,
        periodKey,
        usedCount: 1,
      },
      update: {
        usedCount: { increment: 1 },
      },
    });

    await this.activityService?.record({
      workspaceId,
      actorUserId: context?.actorUserId,
      actionType: 'DATA_EXPORTED',
      entityTitle: context?.entityTitle ?? 'PDF Recruitment Dossier',
      entityLink: context?.entityLink ?? '/billing',
      metadata: {
        format: context?.format ?? 'PDF',
        periodKey,
      },
    });
  }
}
