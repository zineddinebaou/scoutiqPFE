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
  const createdCsvPlayerIds: string[] = [];
  let clubPrivateShadowPlayerId = '';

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
      const cleanupIds = [
        ...(createdGlobalPlayerId ? [createdGlobalPlayerId] : []),
        ...(clubPrivateShadowPlayerId ? [clubPrivateShadowPlayerId] : []),
        ...createdCsvPlayerIds,
      ];
      if (cleanupIds.length > 0) {
        await prisma.player.deleteMany({
          where: { id: { in: cleanupIds } },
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

  it('supports Super Admin CSV template download and idempotent global catalog import while blocking regular club admins', async () => {
    expect(superAdminToken).toBeTruthy();

    // 1. Regular club admin must receive 403 Forbidden on CSV import & template routes
    await request(app.getHttpServer())
      .get('/api/v1/admin/players/import/template')
      .set('Authorization', `Bearer ${clubAdminToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/admin/players/import')
      .set('Authorization', `Bearer ${clubAdminToken}`)
      .attach('file', Buffer.from('fullName,position,nationality\nTest,CM,Algeria\n'), {
        filename: 'unauthorized.csv',
        contentType: 'text/csv',
      })
      .expect(403);

    // 2. Super Admin downloads template CSV with 16 headers and 2 sample rows
    const templateRes = await request(app.getHttpServer())
      .get('/api/v1/admin/players/import/template')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    expect(templateRes.headers['content-type']).toContain('text/csv');
    expect(templateRes.headers['content-disposition']).toContain(
      'scoutiq-global-players-template.csv',
    );
    const templateLines = templateRes.text.trim().split('\n');
    expect(templateLines[0]).toBe(
      'fullName,position,club,league,nationality,age,preferredFoot,marketValue,minutesPlayed,goalsPer90,xgPer90,assistsPer90,xaPer90,progressivePassesPer90,tacklesPer90,interceptionsPer90,contractExpiresAt',
    );
    expect(templateLines.length).toBe(3);

    // Create a club-private player sharing the exact (fullName, club) to guarantee zero tenant overwrite
    const csvPlayerOne = `CSV Global Midfielder ${uniqueSuffix}`;
    const csvPlayerTwo = `CSV Global Forward ${uniqueSuffix}`;
    const sharedClubName = `CSV Isolation FC ${uniqueSuffix}`;

    const shadowClub = await prisma.club.create({
      data: {
        name: sharedClubName,
        country: 'Algeria',
        dataSource: 'TEST_FIXTURE',
      },
    });
    const privateShadow = await prisma.player.create({
      data: {
        workspaceId: clubWorkspaceId,
        fullName: csvPlayerOne,
        nationality: 'Tunisia',
        primaryPosition: 'LB',
        secondaryPositions: [],
        currentClubId: shadowClub.id,
        marketValueEur: 555000,
        dataSource: 'CLUB_PRIVATE_ENTRY',
      },
    });
    clubPrivateShadowPlayerId = privateShadow.id;

    // 3. Super Admin imports CSV (2 valid global rows + 1 invalid row)
    const initialCsv = [
      'fullName,position,club,league,nationality,age,preferredFoot,marketValue,minutesPlayed,goalsPer90,xgPer90,assistsPer90,xaPer90,progressivePassesPer90,tacklesPer90,interceptionsPer90',
      `${csvPlayerOne},CM,${sharedClubName},Ligue 1 Pro,Algeria,22,RIGHT,1800000,1440,0.19,0.16,0.25,0.22,6.40,2.10,1.65`,
      `${csvPlayerTwo},ST,CSV Rovers ${uniqueSuffix},Botola Pro,Morocco,20,LEFT,2500000,1260,0.57,0.50,0.14,0.12,2.15,0.70,0.45`,
      `Invalid Row ${uniqueSuffix},INVALID_POS,Nowhere FC,Test League,,12,BOTH,-100,900,0,0,0,0,0,0,0`,
    ].join('\n');

    const importRes = await request(app.getHttpServer())
      .post('/api/v1/admin/players/import')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .attach('file', Buffer.from(initialCsv, 'utf-8'), {
        filename: 'global-import.csv',
        contentType: 'text/csv',
      })
      .expect(201);

    expect(importRes.body).toMatchObject({
      totalRows: 3,
      created: 2,
      updated: 0,
      skipped: 1,
    });
    expect(
      (importRes.body as { errors: Array<{ row: number }> }).errors,
    ).toEqual(expect.arrayContaining([expect.objectContaining({ row: 4 })]));

    const globalRows = await prisma.player.findMany({
      where: {
        workspaceId: null,
        fullName: { in: [csvPlayerOne, csvPlayerTwo] },
      },
    });
    expect(globalRows).toHaveLength(2);
    for (const p of globalRows) {
      expect(p.workspaceId).toBeNull();
      createdCsvPlayerIds.push(p.id);
    }

    // Verify club-private player was NOT touched
    const intactPrivate = await prisma.player.findUnique({
      where: { id: clubPrivateShadowPlayerId },
    });
    expect(intactPrivate?.workspaceId).toBe(clubWorkspaceId);
    expect(intactPrivate?.nationality).toBe('Tunisia');
    expect(intactPrivate?.marketValueEur).toBe(555000);

    // 4. Re-import updates existing global players idempotently without duplicating rows
    const updateCsv = [
      'fullName,position,club,league,nationality,age,preferredFoot,marketValue,minutesPlayed,goalsPer90,xgPer90,assistsPer90,xaPer90,progressivePassesPer90,tacklesPer90,interceptionsPer90',
      `${csvPlayerOne},CM,${sharedClubName},Ligue 1 Pro,Algeria,22,BOTH,2400000,1620,0.22,0.18,0.28,0.24,6.90,2.30,1.75`,
      `${csvPlayerTwo},ST,CSV Rovers ${uniqueSuffix},Botola Pro,Morocco,20,LEFT,2950000,1350,0.60,0.52,0.15,0.14,2.20,0.75,0.50`,
    ].join('\n');

    const reimportRes = await request(app.getHttpServer())
      .post('/api/v1/admin/players/import')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .attach('file', Buffer.from(updateCsv, 'utf-8'), {
        filename: 'global-reimport.csv',
        contentType: 'text/csv',
      })
      .expect(201);

    expect(reimportRes.body).toEqual({
      totalRows: 2,
      created: 0,
      updated: 2,
      skipped: 0,
      errors: [],
    });

    const updatedPlayerOne = await prisma.player.findFirst({
      where: { workspaceId: null, fullName: csvPlayerOne },
    });
    expect(updatedPlayerOne?.marketValueEur).toBe(2400000);
    expect(updatedPlayerOne?.preferredFoot).toBe('BOTH');
  });
});
