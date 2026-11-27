import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface AuthPayload {
  accessToken: string;
  user: {
    id: string;
    email: string;
    isSuperAdmin?: boolean;
  };
  workspaces: Array<{
    id: string;
    name: string;
    role: string;
  }>;
}

describe('Super Admin Governance Console (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  let superAdminToken = '';
  let clubAdminToken = '';
  let clubWorkspaceId = '';
  let clubUserId = '';
  let createdGlobalPlayerId = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    prisma = app.get(PrismaService);

    // Register a regular club admin to test subscription management + 403 enforcement
    const regRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: `club-admin-${uniqueSuffix}@scoutiq.test`,
        password: 'StrongPassword123!',
        fullName: 'Regular Club Admin',
        clubName: `Admin Governance Test FC ${uniqueSuffix}`,
        preferredLocale: 'en',
        planCode: 'SCOUT',
      })
      .expect(201);

    const regBody = regRes.body as AuthPayload;
    clubAdminToken = regBody.accessToken;
    clubUserId = regBody.user.id;
    clubWorkspaceId = regBody.workspaces[0]?.id ?? '';
    expect(regBody.user.isSuperAdmin).toBe(false);
    expect(clubWorkspaceId).toBeTruthy();
  });

  afterAll(async () => {
    if (prisma) {
      if (createdGlobalPlayerId) {
        await prisma.player.deleteMany({
          where: { id: createdGlobalPlayerId },
        });
      }
      if (clubWorkspaceId) {
        await prisma.workspaceActivity.deleteMany({
          where: { workspaceId: clubWorkspaceId },
        });
        await prisma.subscription.deleteMany({
          where: { workspaceId: clubWorkspaceId },
        });
        await prisma.workspaceMember.deleteMany({
          where: { workspaceId: clubWorkspaceId },
        });
        await prisma.workspace.deleteMany({
          where: { id: clubWorkspaceId },
        });
      }
      if (clubUserId) {
        await prisma.user.deleteMany({
          where: { id: clubUserId },
        });
      }
    }

    if (app) {
      await app.close();
    }
  });

  it('authenticates seeded admin@scoutiq.com cleanly without a club workspace and returns isSuperAdmin: true', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'admin@scoutiq.com',
        password: 'Scoutiq123@',
      })
      .expect(200);

    const body = loginRes.body as AuthPayload;
    expect(body.accessToken).toBeTruthy();
    expect(body.user.email).toBe('admin@scoutiq.com');
    expect(body.user.isSuperAdmin).toBe(true);
    superAdminToken = body.accessToken;

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    expect((meRes.body as { user: { isSuperAdmin?: boolean } }).user.isSuperAdmin).toBe(
      true,
    );
  });

  it('allows Super Admin to read overview KPIs, manage workspace subscriptions, and curate global players while blocking regular club admins with 403', async () => {
    expect(superAdminToken).toBeTruthy();

    // Regular club admin must receive 403 Forbidden across all /api/v1/admin/* endpoints
    await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${clubAdminToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/workspaces/${clubWorkspaceId}/subscription`)
      .set('Authorization', `Bearer ${clubAdminToken}`)
      .send({ planCode: 'CLUB_PRO', status: 'ACTIVE' })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/admin/players')
      .set('Authorization', `Bearer ${clubAdminToken}`)
      .send({
        fullName: 'Unauthorized Admin Insert',
        nationality: 'Algeria',
        primaryPosition: 'CM',
      })
      .expect(403);

    // Super Admin fetches SaaS overview KPIs
    const overviewRes = await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    const overview = overviewRes.body as {
      totalWorkspaces: number;
      activeSubscriptions: number;
      trialOrPendingWorkspaces: number;
      annualRecurringRevenue: number;
      totalGlobalPlayers: number;
      totalPrivatePlayers: number;
      totalUsers: number;
    };

    expect(overview.totalWorkspaces).toBeGreaterThanOrEqual(1);
    expect(overview.activeSubscriptions).toBeGreaterThanOrEqual(1);
    expect(typeof overview.trialOrPendingWorkspaces).toBe('number');
    expect(overview.annualRecurringRevenue).toBeGreaterThan(0);
    expect(typeof overview.totalGlobalPlayers).toBe('number');
    expect(typeof overview.totalPrivatePlayers).toBe('number');
    expect(overview.totalUsers).toBeGreaterThanOrEqual(2);

    // Super Admin upgrades the test club's subscription tier & expiration date
    const nextExpiry = '2028-12-31T23:59:59.000Z';
    const subUpdateRes = await request(app.getHttpServer())
      .patch(`/api/v1/admin/workspaces/${clubWorkspaceId}/subscription`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        planCode: 'CLUB_PRO',
        status: 'ACTIVE',
        expiresAt: nextExpiry,
        paymentStatus: 'PAID',
      })
      .expect(200);

    expect(subUpdateRes.body).toMatchObject({
      workspaceId: clubWorkspaceId,
      subscription: {
        planCode: 'CLUB_PRO',
        status: 'ACTIVE',
        paymentStatus: 'PAID',
      },
    });

    // Super Admin creates a Global SaaS Catalog player (workspaceId = null)
    const globalPlayerName = `Admin Global Prospect ${uniqueSuffix}`;
    const createPlayerRes = await request(app.getHttpServer())
      .post('/api/v1/admin/players')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        fullName: globalPlayerName,
        age: 20,
        nationality: 'Morocco',
        primaryPosition: 'CAM',
        clubName: 'FUS Rabat',
        leagueName: 'Botola Pro',
        marketValueEur: 1200000,
        minutesPlayed: 1120,
        scoutIqRating: 82.4,
        goalsPer90: 0.4,
        assistsPer90: 0.32,
        isSynthetic: true,
      })
      .expect(201);

    const createdPlayer = createPlayerRes.body as {
      id: string;
      workspaceId: string | null;
      scope: string;
      fullName: string;
    };
    createdGlobalPlayerId = createdPlayer.id;
    expect(createdPlayer.workspaceId).toBeNull();
    expect(createdPlayer.scope).toBe('GLOBAL');
    expect(createdPlayer.fullName).toBe(globalPlayerName);

    // Filter global players list
    const listGlobalRes = await request(app.getHttpServer())
      .get(
        `/api/v1/admin/players?scope=GLOBAL&search=${encodeURIComponent(globalPlayerName)}`,
      )
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    expect(
      (listGlobalRes.body as { data: Array<{ id: string; scope: string }> })
        .data,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: createdGlobalPlayerId, scope: 'GLOBAL' }),
      ]),
    );
  });
});
