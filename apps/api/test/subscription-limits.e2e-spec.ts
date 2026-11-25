import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface AuthRegisterResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
  };
  workspaces: Array<{
    id: string;
    name: string;
    role: string;
  }>;
}

describe('Subscription Plan Limits & Upgrade Flow (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  let accessToken = '';
  let workspaceId = '';
  let userId = '';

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
  });

  afterAll(async () => {
    if (prisma) {
      if (workspaceId) {
        await prisma.shortlist.deleteMany({ where: { workspaceId } });
        await prisma.subscription.deleteMany({ where: { workspaceId } });
        await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
        await prisma.workspace.deleteMany({ where: { id: workspaceId } });
      }
      if (userId) {
        await prisma.user.deleteMany({ where: { id: userId } });
      }
    }

    if (app) {
      await app.close();
    }
  });

  it('serves active annual plans publicly via GET /api/v1/billing/plans', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/billing/plans')
      .expect(200);

    const plans = res.body as Array<{ code: string; annualPriceEur: number | null }>;
    expect(plans.length).toBeGreaterThanOrEqual(5);
    expect(plans.some((p) => p.code === 'SCOUT' && p.annualPriceEur === 99)).toBe(
      true,
    );
    expect(
      plans.some((p) => p.code === 'CLUB_STARTER' && p.annualPriceEur === 499),
    ).toBe(true);
  });

  it('enforces SCOUT maxShortlists=3 and unlocks the 4th shortlist immediately after upgrading to CLUB_STARTER', async () => {
    // 1. Register a new club on the SCOUT plan
    const registerRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: `scout-limit-${uniqueSuffix}@scoutiq.test`,
        password: 'StrongPassword123!',
        fullName: 'Solo Scout Admin',
        clubName: `Scout Limit Test ${uniqueSuffix}`,
        preferredLocale: 'en',
        planCode: 'SCOUT',
      })
      .expect(201);

    const authBody = registerRes.body as AuthRegisterResponse;
    accessToken = authBody.accessToken;
    userId = authBody.user.id;
    workspaceId = authBody.workspaces[0]?.id ?? '';
    expect(workspaceId).toBeTruthy();

    // 2. Verify active SCOUT subscription & initial shortlist usage
    const billingRes = await request(app.getHttpServer())
      .get('/api/v1/billing/workspace')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('x-workspace-id', workspaceId)
      .expect(200);

    expect(billingRes.body).toMatchObject({
      subscription: { status: 'ACTIVE' },
      plan: { code: 'SCOUT' },
      usage: {
        shortlists: { used: 0, limit: 3 },
      },
    });

    // 3. Create 3 shortlists (within SCOUT limit of 3)
    for (let i = 1; i <= 3; i += 1) {
      await request(app.getHttpServer())
        .post('/api/v1/scouting/shortlists')
        .set('Authorization', `Bearer ${accessToken}`)
        .set('x-workspace-id', workspaceId)
        .send({
          name: `Scout Shortlist #${i} (${uniqueSuffix})`,
          priority: 'HIGH',
        })
        .expect(201);
    }

    // 4. 4th shortlist creation MUST be rejected with 403 SUBSCRIPTION_LIMIT_REACHED
    const limitRes = await request(app.getHttpServer())
      .post('/api/v1/scouting/shortlists')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        name: `Scout Shortlist #4 Blocked (${uniqueSuffix})`,
        priority: 'MEDIUM',
      })
      .expect(403);

    expect(limitRes.body).toMatchObject({
      code: 'SUBSCRIPTION_LIMIT_REACHED',
      metric: 'SHORTLISTS',
      currentUsage: 3,
      limit: 3,
    });

    // 5. Upgrade subscription to CLUB_STARTER (maxShortlists: 15)
    const upgradeRes = await request(app.getHttpServer())
      .post('/api/v1/billing/subscribe')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ planCode: 'CLUB_STARTER' })
      .expect(201);

    expect(upgradeRes.body).toMatchObject({
      subscription: { status: 'ACTIVE' },
      plan: { code: 'CLUB_STARTER' },
      usage: {
        shortlists: { used: 3, limit: 15 },
      },
    });

    // 6. 4th shortlist creation now succeeds immediately
    await request(app.getHttpServer())
      .post('/api/v1/scouting/shortlists')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        name: `Starter Shortlist #4 Unlocked (${uniqueSuffix})`,
        priority: 'HIGH',
      })
      .expect(201);
  });
});
