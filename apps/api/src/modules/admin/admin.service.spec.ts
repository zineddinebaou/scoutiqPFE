import {
  ForbiddenException,
  NotFoundException,
  type ExecutionContext,
} from '@nestjs/common';
import { PlanTier, SubscriptionStatus } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SuperAdminGuard } from '../../common/guards/super-admin.guard.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { AdminService } from './admin.service.js';

describe('SuperAdminGuard & AdminService', () => {
  const originalEnv = process.env.SUPER_ADMIN_EMAILS;

  const workspaceCount = vi.fn();
  const subscriptionFindMany = vi.fn();
  const subscriptionPlanFindMany = vi.fn();
  const playerCount = vi.fn();
  const userCount = vi.fn();
  const workspaceFindUnique = vi.fn();
  const subscriptionPlanFindUnique = vi.fn();
  const subscriptionUpsert = vi.fn();
  const playerFindUnique = vi.fn();
  const playerDelete = vi.fn();

  const prismaMock = {
    workspace: {
      count: workspaceCount,
      findUnique: workspaceFindUnique,
    },
    subscription: {
      findMany: subscriptionFindMany,
      upsert: subscriptionUpsert,
    },
    subscriptionPlan: {
      findMany: subscriptionPlanFindMany,
      findUnique: subscriptionPlanFindUnique,
    },
    player: {
      count: playerCount,
      findUnique: playerFindUnique,
      delete: playerDelete,
    },
    user: {
      count: userCount,
    },
  } as unknown as PrismaService;

  let service: AdminService;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SUPER_ADMIN_EMAILS = 'founder@scoutiq.io,ops@scoutiq.io';
    service = new AdminService(prismaMock);
  });

  afterEach(() => {
    process.env.SUPER_ADMIN_EMAILS = originalEnv;
  });

  it('SuperAdminGuard allows configured emails and blocks non-admin users', () => {
    const guard = new SuperAdminGuard();
    const makeCtx = (email: string) =>
      ({
        switchToHttp: () => ({
          getRequest: () => ({ user: { id: 'u1', email } }),
        }),
      }) as unknown as ExecutionContext;

    expect(guard.canActivate(makeCtx('Founder@ScoutIQ.io'))).toBe(true);
    expect(() => guard.canActivate(makeCtx('director@club.dz'))).toThrow(
      ForbiddenException,
    );
  });

  it('computes SaaS ARR and active vs inactive subscription counts in getOverview', async () => {
    workspaceCount.mockResolvedValue(4);
    subscriptionFindMany.mockResolvedValue([
      {
        status: SubscriptionStatus.ACTIVE,
        plan: { code: PlanTier.CLUB_PRO, name: 'Club Pro', annualPriceEur: 999 },
      },
      {
        status: SubscriptionStatus.ACTIVE,
        plan: {
          code: PlanTier.CLUB_STARTER,
          name: 'Club Starter',
          annualPriceEur: 499,
        },
      },
      {
        status: SubscriptionStatus.SUSPENDED,
        plan: { code: PlanTier.SCOUT, name: 'Scout', annualPriceEur: 99 },
      },
    ]);
    subscriptionPlanFindMany.mockResolvedValue([
      { code: PlanTier.SCOUT, name: 'Scout', annualPriceEur: 99 },
      { code: PlanTier.CLUB_STARTER, name: 'Club Starter', annualPriceEur: 499 },
      { code: PlanTier.CLUB_PRO, name: 'Club Pro', annualPriceEur: 999 },
    ]);
    playerCount.mockResolvedValue(85);
    userCount.mockResolvedValue(12);

    const overview = await service.getOverview();

    expect(overview.totalWorkspaces).toBe(4);
    expect(overview.activeSubscriptions).toBe(2);
    expect(overview.inactiveSubscriptions).toBe(2);
    expect(overview.arr).toBe(1498);
    expect(overview.totalPlayers).toBe(85);
  });

  it('updates workspace subscription plan, status, and expiration date', async () => {
    workspaceFindUnique.mockResolvedValue({
      id: 'ws-1',
      subscription: {
        id: 'sub-1',
        planId: 'plan-old',
        status: SubscriptionStatus.PENDING,
        expiresAt: new Date('2027-01-01T00:00:00Z'),
        paymentStatus: 'UNPAID',
      },
    });
    subscriptionPlanFindUnique.mockResolvedValue({
      id: 'plan-pro',
      code: PlanTier.CLUB_PRO,
      name: 'Club Professional',
      annualPriceEur: 999,
      currency: 'EUR',
    });
    const newExpiry = new Date('2028-06-01T00:00:00.000Z');
    subscriptionUpsert.mockResolvedValue({
      id: 'sub-1',
      status: SubscriptionStatus.ACTIVE,
      startDate: new Date('2026-11-27T00:00:00Z'),
      renewalDate: newExpiry,
      expiresAt: newExpiry,
      paymentStatus: 'PAID',
      plan: {
        code: PlanTier.CLUB_PRO,
        name: 'Club Professional',
        annualPriceEur: 999,
        currency: 'EUR',
      },
    });

    const result = await service.updateWorkspaceSubscription('ws-1', {
      planCode: PlanTier.CLUB_PRO,
      status: SubscriptionStatus.ACTIVE,
      expiresAt: '2028-06-01T00:00:00.000Z',
    });

    expect(result.subscription.planCode).toBe(PlanTier.CLUB_PRO);
    expect(result.subscription.status).toBe(SubscriptionStatus.ACTIVE);
    expect(subscriptionUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { workspaceId: 'ws-1' },
      }),
    );
  });

  it('throws NotFoundException when deleting a non-existent player', async () => {
    playerFindUnique.mockResolvedValue(null);
    await expect(service.deletePlayer('missing-id')).rejects.toThrow(
      NotFoundException,
    );
    expect(playerDelete).not.toHaveBeenCalled();
  });
});
