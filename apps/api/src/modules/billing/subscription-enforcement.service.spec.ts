import { ForbiddenException } from '@nestjs/common';
import { PlanTier, SubscriptionStatus, UsageMetricType } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { SubscriptionEnforcementService } from './subscription-enforcement.service.js';

describe('SubscriptionEnforcementService', () => {
  const subscriptionFindUnique = vi.fn();
  const usageFindUnique = vi.fn();
  const usageUpsert = vi.fn();
  const shortlistCount = vi.fn();
  const shortlistPlayerCount = vi.fn();
  const memberCount = vi.fn();
  const playerCount = vi.fn();

  const prismaMock = {
    subscription: { findUnique: subscriptionFindUnique },
    subscriptionUsage: {
      findUnique: usageFindUnique,
      upsert: usageUpsert,
    },
    shortlist: { count: shortlistCount },
    shortlistPlayer: { count: shortlistPlayerCount },
    workspaceMember: { count: memberCount },
    player: { count: playerCount },
  } as unknown as PrismaService;

  const service = new SubscriptionEnforcementService(prismaMock);

  const futureDate = new Date(Date.now() + 86_400_000 * 30);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws ForbiddenException when workspace has no subscription', async () => {
    subscriptionFindUnique.mockResolvedValue(null);

    await expect(service.assertShortlistCapacity('ws-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('throws ForbiddenException when subscription is not ACTIVE', async () => {
    subscriptionFindUnique.mockResolvedValue({
      id: 'sub-1',
      status: SubscriptionStatus.SUSPENDED,
      expiresAt: futureDate,
      plan: { code: PlanTier.SCOUT, name: 'Scout', limits: {} },
    });

    await expect(service.assertAndRecordAiUsage('ws-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('records monthly AI usage when within plan quota and blocks with structured payload when limit reached', async () => {
    subscriptionFindUnique.mockResolvedValue({
      id: 'sub-1',
      status: SubscriptionStatus.ACTIVE,
      expiresAt: futureDate,
      plan: {
        code: PlanTier.SCOUT,
        name: 'Scout',
        limits: { maxAiRequestsPerMonth: 30 },
      },
    });
    usageFindUnique.mockResolvedValueOnce({ usedCount: 29 });
    usageUpsert.mockResolvedValueOnce({ usedCount: 30 });

    await service.assertAndRecordAiUsage('ws-1');
    expect(usageUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          subscriptionId_metricType_periodKey: expect.objectContaining({
            metricType: UsageMetricType.AI_REQUEST,
          }),
        }),
      }),
    );

    usageFindUnique.mockResolvedValueOnce({ usedCount: 30 });

    try {
      await service.assertAndRecordAiUsage('ws-1');
      expect.unreachable('Expected ForbiddenException');
    } catch (err) {
      expect(err).toBeInstanceOf(ForbiddenException);
      const response = (err as ForbiddenException).getResponse() as Record<
        string,
        unknown
      >;
      expect(response).toMatchObject({
        code: 'PLAN_LIMIT_EXCEEDED',
        metric: UsageMetricType.AI_REQUEST,
        currentUsage: 30,
        limit: 30,
      });
      expect(typeof response.resetsAt).toBe('string');
      expect(typeof response.upgradeHint).toBe('string');
    }
  });

  it('enforces shortlist, shortlist player, report, and member limits independently of RBAC roles', async () => {
    subscriptionFindUnique.mockResolvedValue({
      id: 'sub-1',
      status: SubscriptionStatus.ACTIVE,
      expiresAt: futureDate,
      plan: {
        code: PlanTier.SCOUT,
        name: 'Scout',
        limits: {
          maxShortlists: 3,
          maxShortlistPlayers: 30,
          maxReportsPerYear: 50,
          maxMembers: 1,
        },
      },
    });

    shortlistCount.mockResolvedValue(3);
    await expect(service.assertShortlistCapacity('ws-1')).rejects.toThrow(
      ForbiddenException,
    );

    shortlistPlayerCount.mockResolvedValue(30);
    await expect(service.assertShortlistPlayerCapacity('ws-1')).rejects.toThrow(
      ForbiddenException,
    );

    usageFindUnique.mockResolvedValue({ usedCount: 50 });
    await expect(service.assertAndRecordReportUsage('ws-1')).rejects.toThrow(
      ForbiddenException,
    );

    memberCount.mockResolvedValue(1);
    await expect(service.assertMemberCapacity('ws-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('records annual DATA_EXPORT usage and blocks exports once maxExportsPerYear is reached', async () => {
    subscriptionFindUnique.mockResolvedValue({
      id: 'sub-1',
      status: SubscriptionStatus.ACTIVE,
      expiresAt: futureDate,
      plan: {
        code: PlanTier.SCOUT,
        name: 'Scout',
        limits: {
          maxExportsPerYear: 12,
        },
      },
    });

    usageFindUnique.mockResolvedValueOnce({ usedCount: 11 });
    usageUpsert.mockResolvedValueOnce({ usedCount: 12 });

    await service.assertAndRecordExportUsage('ws-1');
    expect(usageUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          subscriptionId_metricType_periodKey: expect.objectContaining({
            metricType: UsageMetricType.DATA_EXPORT,
          }),
        }),
      }),
    );

    usageFindUnique.mockResolvedValueOnce({ usedCount: 12 });
    await expect(service.assertAndRecordExportUsage('ws-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('allows unlimited usage for CLUB_ENTERPRISE null limits', async () => {
    subscriptionFindUnique.mockResolvedValue({
      id: 'sub-ent',
      status: SubscriptionStatus.ACTIVE,
      expiresAt: futureDate,
      plan: {
        code: PlanTier.CLUB_ENTERPRISE,
        name: 'Club Enterprise',
        limits: {
          maxShortlists: null,
          maxShortlistPlayers: null,
          maxReportsPerYear: null,
          maxAiRequestsPerMonth: null,
          maxMembers: null,
        },
      },
    });
    usageFindUnique.mockResolvedValue({ usedCount: 9999 });
    usageUpsert.mockResolvedValue({ usedCount: 10000 });

    await expect(service.assertShortlistCapacity('ws-ent')).resolves.toBeUndefined();
    await expect(service.assertMemberCapacity('ws-ent')).resolves.toBeUndefined();
    await expect(service.assertAndRecordAiUsage('ws-ent')).resolves.toBeUndefined();
    await expect(
      service.assertPrivatePlayerCapacity('ws-ent', 500),
    ).resolves.toBeUndefined();
    await expect(
      service.assertCompareCapacity('ws-ent', 4),
    ).resolves.toBeUndefined();
    await expect(
      service.assertAndRecordExportUsage('ws-ent', { format: 'PDF' }),
    ).resolves.toBeUndefined();
  });

  it('enforces B2B STARTER caps (3 members, 50 private players, 2 compare, no PDF export) with PLAN_LIMIT_EXCEEDED', async () => {
    subscriptionFindUnique.mockResolvedValue({
      id: 'sub-starter',
      status: SubscriptionStatus.ACTIVE,
      startDate: new Date(Date.now() - 86_400_000),
      expiresAt: futureDate,
      plan: {
        code: PlanTier.CLUB_STARTER,
        name: 'Club Starter',
        limits: {},
      },
    });

    playerCount.mockResolvedValue(50);
    await expect(
      service.assertPrivatePlayerCapacity('ws-starter', 1),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.assertCompareCapacity('ws-starter', 3),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.assertAndRecordExportUsage('ws-starter', { format: 'PDF' }),
    ).rejects.toThrow(ForbiddenException);
  });
});
