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
  const extraUserIds: string[] = [];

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
      if (extraUserIds.length > 0) {
        await prisma.user.deleteMany({
          where: { id: { in: extraUserIds } },
        });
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

  it('enforces SCOUT maxShortlists=3 and unlocks the 4th shortlist immediately after upgrading to CLUB_PRO', async () => {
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

    // 4. 4th shortlist creation MUST be rejected with 403 PLAN_LIMIT_EXCEEDED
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
      code: 'PLAN_LIMIT_EXCEEDED',
      metric: 'SHORTLISTS',
      currentUsage: 3,
      limit: 3,
    });

    // 5. Upgrade subscription to CLUB_PRO (unlimited shortlists)
    const upgradeRes = await request(app.getHttpServer())
      .post('/api/v1/billing/subscribe')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ planCode: 'CLUB_PRO' })
      .expect(201);

    expect(upgradeRes.body).toMatchObject({
      subscription: { status: 'ACTIVE' },
      plan: { code: 'CLUB_PRO' },
      usage: {
        shortlists: { used: 3, limit: null },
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

  it('blocks adding workspace members beyond plan limits.maxMembers with PLAN_LIMIT_EXCEEDED', async () => {
    // 1. Register a club on SCOUT (maxMembers: 1 -> owner already occupies 1/1 seat)
    const scoutEmail = `member-cap-owner-${uniqueSuffix}@scoutiq.test`;
    const regRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: scoutEmail,
        password: 'StrongPassword123!',
        fullName: 'Cap Test Admin',
        clubName: `Member Cap Test ${uniqueSuffix}`,
        preferredLocale: 'en',
        planCode: 'SCOUT',
      })
      .expect(201);

    const regBody = regRes.body as AuthRegisterResponse;
    const ownerToken = regBody.accessToken;
    const wsId = regBody.workspaces[0]?.id ?? '';
    extraUserIds.push(regBody.user.id);

    // 2. Attempting to add a 2nd member under SCOUT MUST fail with 403 PLAN_LIMIT_EXCEEDED
    const blockedRes = await request(app.getHttpServer())
      .post('/api/v1/workspaces/members')
      .set('Authorization', `Bearer ${ownerToken}`)
      .set('x-workspace-id', wsId)
      .send({
        email: `blocked-scout-${uniqueSuffix}@scoutiq.test`,
        fullName: 'Blocked Scout',
        role: 'SCOUT',
      })
      .expect(403);

    expect(blockedRes.body).toMatchObject({
      code: 'PLAN_LIMIT_EXCEEDED',
      metric: 'WORKSPACE_MEMBERS',
      currentUsage: 1,
      limit: 1,
    });

    // 3. Upgrade to AGENT (maxMembers: 3) -> adding up to 2 more members succeeds, 4th member is blocked
    await request(app.getHttpServer())
      .post('/api/v1/billing/subscribe')
      .set('Authorization', `Bearer ${ownerToken}`)
      .set('x-workspace-id', wsId)
      .send({ planCode: 'AGENT' })
      .expect(201);

    for (const idx of [1, 2]) {
      const addRes = await request(app.getHttpServer())
        .post('/api/v1/workspaces/members')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('x-workspace-id', wsId)
        .send({
          email: `agent-member-${idx}-${uniqueSuffix}@scoutiq.test`,
          fullName: `Agent Scout ${idx}`,
          role: 'SCOUT',
        })
        .expect(201);

      const added = addRes.body as { userId: string };
      extraUserIds.push(added.userId);
    }

    const overAgentLimitRes = await request(app.getHttpServer())
      .post('/api/v1/workspaces/members')
      .set('Authorization', `Bearer ${ownerToken}`)
      .set('x-workspace-id', wsId)
      .send({
        email: `over-limit-${uniqueSuffix}@scoutiq.test`,
        fullName: 'Fourth Seat Blocked',
        role: 'ANALYST',
      })
      .expect(403);

    expect(overAgentLimitRes.body).toMatchObject({
      code: 'PLAN_LIMIT_EXCEEDED',
      metric: 'WORKSPACE_MEMBERS',
      currentUsage: 3,
      limit: 3,
    });

    // Clean up child workspace explicitly before deleting users in afterAll
    await prisma.workspace.deleteMany({ where: { id: wsId } });
  });

  it('tracks DATA_EXPORT usage on PDF export and blocks exports once maxExportsPerYear is reached', async () => {
    const player = await prisma.player.findFirst({
      select: { id: true },
      orderBy: { id: 'asc' },
    });
    expect(player?.id).toBeTruthy();
    const playerId = player!.id;

    // 1. Register a club on SCOUT (maxExportsPerYear: 12)
    const regRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: `pdf-export-cap-${uniqueSuffix}@scoutiq.test`,
        password: 'StrongPassword123!',
        fullName: 'PDF Export Scout',
        clubName: `PDF Export Test ${uniqueSuffix}`,
        preferredLocale: 'en',
        planCode: 'SCOUT',
      })
      .expect(201);

    const regBody = regRes.body as AuthRegisterResponse;
    const token = regBody.accessToken;
    const wsId = regBody.workspaces[0]?.id ?? '';
    extraUserIds.push(regBody.user.id);

    // 2. First export returns valid PDF binary with attachment header
    const firstPdfRes = await request(app.getHttpServer())
      .get(`/api/v1/players/${playerId}/export/pdf`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', wsId)
      .expect(200);

    expect(firstPdfRes.headers['content-type']).toContain('application/pdf');
    expect(firstPdfRes.headers['content-disposition']).toContain(
      `scoutiq-dossier-${playerId}.pdf`,
    );
    expect(firstPdfRes.body.length).toBeGreaterThan(500);

    // 3. Exhaust remaining 11 exports (total 12/12 on SCOUT)
    for (let i = 2; i <= 12; i += 1) {
      await request(app.getHttpServer())
        .get(`/api/v1/players/${playerId}/export/pdf`)
        .set('Authorization', `Bearer ${token}`)
        .set('x-workspace-id', wsId)
        .expect(200);
    }

    // 4. Verify billing telemetry reports 12/12 dataExports used
    const billingRes = await request(app.getHttpServer())
      .get('/api/v1/billing/workspace')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', wsId)
      .expect(200);

    expect(billingRes.body).toMatchObject({
      usage: {
        dataExports: { used: 12, limit: 12 },
      },
    });

    // 5. 13th export MUST be rejected with 403 PLAN_LIMIT_EXCEEDED
    const blockedExportRes = await request(app.getHttpServer())
      .get(`/api/v1/players/${playerId}/export/pdf`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', wsId)
      .expect(403);

    expect(blockedExportRes.body).toMatchObject({
      code: 'PLAN_LIMIT_EXCEEDED',
      metric: 'DATA_EXPORT',
      currentUsage: 12,
      limit: 12,
    });

    await prisma.workspace.deleteMany({ where: { id: wsId } });
  });

  it('enforces B2B CLUB_STARTER limits (3 members, 50 private players, 2 compare, no PDF export) and unlocks on CLUB_PRO upgrade', async () => {
    const starterEmail = `b2b-starter-${uniqueSuffix}@scoutiq.test`;
    const regRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: starterEmail,
        password: 'StrongPassword123!',
        fullName: 'Starter Club Admin',
        clubName: `B2B Starter Test ${uniqueSuffix}`,
        preferredLocale: 'en',
        planCode: 'CLUB_STARTER',
      })
      .expect(201);

    const regBody = regRes.body as AuthRegisterResponse;
    const token = regBody.accessToken;
    const wsId = regBody.workspaces[0]?.id ?? '';
    extraUserIds.push(regBody.user.id);

    // 1. Live usage endpoint reflects STARTER quotas
    const initialUsageRes = await request(app.getHttpServer())
      .get('/api/v1/workspaces/current/usage')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', wsId)
      .expect(200);

    expect(initialUsageRes.body).toMatchObject({
      plan: { code: 'CLUB_STARTER', canonicalTier: 'STARTER' },
      limits: {
        maxMembers: 3,
        maxPrivatePlayers: 50,
        maxShortlists: 3,
        maxComparePlayers: 2,
        monthlyAiQueries: 50,
        canExportPdf: false,
      },
      usage: {
        membersUsed: 1,
        privatePlayersUsed: 0,
        canExportPdf: false,
      },
    });

    // 2. PDF export is gated with 403 PLAN_LIMIT_EXCEEDED on CLUB_STARTER
    const globalPlayer = await prisma.player.findFirst({
      where: { workspaceId: null },
      select: { id: true },
      orderBy: { id: 'asc' },
    });
    expect(globalPlayer?.id).toBeTruthy();

    const blockedPdfRes = await request(app.getHttpServer())
      .get(`/api/v1/players/${globalPlayer!.id}/export/pdf`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', wsId)
      .expect(403);

    expect(blockedPdfRes.body).toMatchObject({
      code: 'PLAN_LIMIT_EXCEEDED',
      metric: 'PDF_EXPORT',
    });

    // 3. Adding 2nd & 3rd members succeeds, 4th member is blocked with 403 PLAN_LIMIT_EXCEEDED
    for (const idx of [2, 3]) {
      const mRes = await request(app.getHttpServer())
        .post('/api/v1/workspaces/members')
        .set('Authorization', `Bearer ${token}`)
        .set('x-workspace-id', wsId)
        .send({
          email: `starter-seat-${idx}-${uniqueSuffix}@scoutiq.test`,
          fullName: `Starter Scout ${idx}`,
          role: 'SCOUT',
        })
        .expect(201);
      extraUserIds.push((mRes.body as { userId: string }).userId);
    }

    const fourthSeatRes = await request(app.getHttpServer())
      .post('/api/v1/workspaces/members')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', wsId)
      .send({
        email: `starter-seat-4-${uniqueSuffix}@scoutiq.test`,
        fullName: 'Blocked 4th Seat',
        role: 'SCOUT',
      })
      .expect(403);

    expect(fourthSeatRes.body).toMatchObject({
      code: 'PLAN_LIMIT_EXCEEDED',
      metric: 'WORKSPACE_MEMBERS',
      currentUsage: 3,
      limit: 3,
    });

    // 4. Bulk importing 51 private players exceeds maxPrivatePlayers: 50 -> 403 PLAN_LIMIT_EXCEEDED
    const fiftyOneRecords = Array.from({ length: 51 }, (_, i) => ({
      fullName: `Private Import ${i + 1} ${uniqueSuffix}`,
      age: 20,
      nationality: 'Algeria',
      primaryPosition: 'CM',
      clubName: 'Academy Private FC',
      competitionName: 'Regional U21',
      seasonLabel: '2025/2026',
      appearances: 12,
      starts: 10,
      minutesPlayed: 900,
      goals: 2,
      assists: 2,
      xg: 1.5,
      xa: 1.8,
      progressivePasses: 50,
      progressiveCarries: 25,
      tacklesWon: 15,
      interceptions: 12,
      aerialsWon: 10,
      aerialsTotal: 18,
      pressures: 150,
    }));

    const blockedImportRes = await request(app.getHttpServer())
      .post('/api/v1/imports/players')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', wsId)
      .send({
        dataSource: 'STARTER_CLUB_IMPORT',
        isSynthetic: true,
        records: fiftyOneRecords,
      })
      .expect(403);

    expect(blockedImportRes.body).toMatchObject({
      code: 'PLAN_LIMIT_EXCEEDED',
      metric: 'PRIVATE_PLAYERS',
      limit: 50,
    });

    // 5. Compare > 2 players is blocked on CLUB_STARTER
    const threePlayers = await prisma.player.findMany({
      where: { workspaceId: null },
      select: { id: true },
      take: 3,
    });
    if (threePlayers.length === 3) {
      const blockedCompare = await request(app.getHttpServer())
        .get(
          `/api/v1/players/compare?ids=${threePlayers.map((p) => p.id).join(',')}`,
        )
        .set('Authorization', `Bearer ${token}`)
        .set('x-workspace-id', wsId)
        .expect(403);

      expect(blockedCompare.body).toMatchObject({
        code: 'PLAN_LIMIT_EXCEEDED',
        metric: 'COMPARE_PLAYERS',
        limit: 2,
      });
    }

    // 6. Upgrade to CLUB_PRO -> 4th seat, PDF export, 51 private players, and 3-player compare all succeed!
    await request(app.getHttpServer())
      .post('/api/v1/billing/subscribe')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', wsId)
      .send({ planCode: 'CLUB_PRO' })
      .expect(201);

    const fourthSeatUnlocked = await request(app.getHttpServer())
      .post('/api/v1/workspaces/members')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', wsId)
      .send({
        email: `pro-seat-4-${uniqueSuffix}@scoutiq.test`,
        fullName: 'Pro 4th Seat',
        role: 'SCOUT',
      })
      .expect(201);
    extraUserIds.push((fourthSeatUnlocked.body as { userId: string }).userId);

    const proPdfRes = await request(app.getHttpServer())
      .get(`/api/v1/players/${globalPlayer!.id}/export/pdf`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', wsId)
      .expect(200);
    expect(proPdfRes.headers['content-type']).toContain('application/pdf');

    const proImportRes = await request(app.getHttpServer())
      .post('/api/v1/imports/players')
      .set('Authorization', `Bearer ${token}`)
      .set('x-workspace-id', wsId)
      .send({
        dataSource: 'PRO_CLUB_IMPORT',
        isSynthetic: true,
        records: fiftyOneRecords,
      })
      .expect(201);
    expect((proImportRes.body as { createdPlayers: number }).createdPlayers).toBe(
      51,
    );

    if (threePlayers.length === 3) {
      await request(app.getHttpServer())
        .get(
          `/api/v1/players/compare?ids=${threePlayers.map((p) => p.id).join(',')}`,
        )
        .set('Authorization', `Bearer ${token}`)
        .set('x-workspace-id', wsId)
        .expect(200);
    }

    await prisma.player.deleteMany({ where: { workspaceId: wsId } });
    await prisma.workspace.deleteMany({ where: { id: wsId } });
  });
});
