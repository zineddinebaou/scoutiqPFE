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

describe('Multi-Tenant Workspace Isolation (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  let clubAToken = '';
  let clubAWorkspaceId = '';
  let clubAUserId = '';
  const extraCleanupUserIds: string[] = [];

  let clubBToken = '';
  let clubBWorkspaceId = '';
  let clubBUserId = '';

  let testPlayerId = '';
  let createdFallbackPlayer = false;
  let clubAShortlistId = '';
  let clubAReportId = '';
  let clubAPipelineId = '';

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

    // Ensure at least one global player exists for shortlist/report/pipeline isolation checks
    const existingPlayer = await prisma.player.findFirst({
      where: { workspaceId: null },
      select: { id: true },
    });

    if (existingPlayer) {
      testPlayerId = existingPlayer.id;
    } else {
      const syntheticPlayer = await prisma.player.create({
        data: {
          fullName: `Tenant Isolation Target ${uniqueSuffix}`,
          nationality: 'Algeria',
          primaryPosition: 'CDM',
          secondaryPositions: ['CM'],
          isSynthetic: true,
          dataSource: 'E2E_TENANT_ISOLATION_TEST',
        },
        select: { id: true },
      });
      testPlayerId = syntheticPlayer.id;
      createdFallbackPlayer = true;
    }

    // 1. Register Club A
    const clubARes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: `club-a-${uniqueSuffix}@scoutiq.test`,
        password: 'SecurePassword123!',
        fullName: 'Club A Sporting Director',
        clubName: `Club A FC ${uniqueSuffix}`,
        preferredLocale: 'en',
      })
      .expect(201);

    const clubABody = clubARes.body as AuthRegisterResponse;
    clubAToken = clubABody.accessToken;
    clubAUserId = clubABody.user.id;
    clubAWorkspaceId = clubABody.workspaces[0]?.id ?? '';
    expect(clubAWorkspaceId).toBeTruthy();

    // 2. Register Club B
    const clubBRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: `club-b-${uniqueSuffix}@scoutiq.test`,
        password: 'SecurePassword123!',
        fullName: 'Club B Sporting Director',
        clubName: `Club B FC ${uniqueSuffix}`,
        preferredLocale: 'fr',
      })
      .expect(201);

    const clubBBody = clubBRes.body as AuthRegisterResponse;
    clubBToken = clubBBody.accessToken;
    clubBUserId = clubBBody.user.id;
    clubBWorkspaceId = clubBBody.workspaces[0]?.id ?? '';
    expect(clubBWorkspaceId).toBeTruthy();
    expect(clubBWorkspaceId).not.toBe(clubAWorkspaceId);

    // 3. Create Club A private Shortlist + attach player
    const shortlistRes = await request(app.getHttpServer())
      .post('/api/v1/scouting/shortlists')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        name: `Club A Priority Targets ${uniqueSuffix}`,
        description: 'Confidential shortlist owned exclusively by Club A',
        priority: 'HIGH',
      })
      .expect(201);

    clubAShortlistId = (shortlistRes.body as { id: string }).id;
    expect(clubAShortlistId).toBeTruthy();

    await request(app.getHttpServer())
      .post(`/api/v1/scouting/shortlists/${clubAShortlistId}/players`)
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        playerId: testPlayerId,
        priority: 'HIGH',
        notes: 'Club A private recruitment note',
      })
      .expect(201);

    // 4. Create Club A private Scouting Report
    const reportRes = await request(app.getHttpServer())
      .post('/api/v1/scouting/reports')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        playerId: testPlayerId,
        matchContext: `Club A Private Match Review ${uniqueSuffix}`,
        minutesObserved: 90,
        technicalRating: 8,
        tacticalRating: 8,
        physicalRating: 7,
        mentalRating: 8,
        strengths: 'Line-breaking passes under pressure',
        weaknesses: 'Needs improvement on weaker foot',
        overallAssessment: 'Strong shortlist candidate for Club A',
        recommendation: 'SHORTLIST',
      })
      .expect(201);

    clubAReportId = (reportRes.body as { id: string }).id;
    expect(clubAReportId).toBeTruthy();

    // 5. Create Club A private Pipeline Entry
    const pipelineRes = await request(app.getHttpServer())
      .post('/api/v1/scouting/pipeline')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        playerId: testPlayerId,
        stage: 'SCOUTING',
        priority: 'HIGH',
        notes: 'Club A active transfer target',
      })
      .expect(201);

    clubAPipelineId = (pipelineRes.body as { id: string }).id;
    expect(clubAPipelineId).toBeTruthy();
  });

  afterAll(async () => {
    if (prisma) {
      const workspaceIds = [clubAWorkspaceId, clubBWorkspaceId].filter(Boolean);
      const userIds = [clubAUserId, clubBUserId, ...extraCleanupUserIds].filter(
        Boolean,
      );

      if (workspaceIds.length > 0) {
        await prisma.workspaceActivity.deleteMany({
          where: { workspaceId: { in: workspaceIds } },
        });
        await prisma.matchScorecard.deleteMany({
          where: { workspaceId: { in: workspaceIds } },
        });
        await prisma.tacticalLineup.deleteMany({
          where: { workspaceId: { in: workspaceIds } },
        });
        await prisma.matchScoutingLog.deleteMany({
          where: { workspaceId: { in: workspaceIds } },
        });
        await prisma.scoutingAssignment.deleteMany({
          where: { workspaceId: { in: workspaceIds } },
        });
        await prisma.scoutingReport.deleteMany({
          where: { workspaceId: { in: workspaceIds } },
        });
        await prisma.shortlistPlayer.deleteMany({
          where: { workspaceId: { in: workspaceIds } },
        });
        await prisma.shortlist.deleteMany({
          where: { workspaceId: { in: workspaceIds } },
        });
        await prisma.pipelineEntry.deleteMany({
          where: { workspaceId: { in: workspaceIds } },
        });
        await prisma.player.deleteMany({
          where: { workspaceId: { in: workspaceIds } },
        });
        await prisma.workspaceMember.deleteMany({
          where: { workspaceId: { in: workspaceIds } },
        });
        await prisma.workspace.deleteMany({
          where: { id: { in: workspaceIds } },
        });
      }

      if (userIds.length > 0) {
        await prisma.user.deleteMany({
          where: { id: { in: userIds } },
        });
      }

      if (createdFallbackPlayer && testPlayerId) {
        await prisma.player.deleteMany({
          where: { id: testPlayerId },
        });
      }
    }

    if (app) {
      await app.close();
    }
  });

  it('rejects Club B with 403 Forbidden when spoofing Club A x-workspace-id header', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/scouting/shortlists')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/scouting/reports')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/v1/scouting/shortlists/${clubAShortlistId}/players`)
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({ playerId: testPlayerId })
      .expect(403);

    await request(app.getHttpServer())
      .delete(
        `/api/v1/scouting/shortlists/${clubAShortlistId}/players/${testPlayerId}`,
      )
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/scouting/pipeline/${clubAPipelineId}/stage`)
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({ stage: 'REJECTED' })
      .expect(403);
  });

  it('rejects authenticated requests missing the x-workspace-id header with 403 Forbidden', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/scouting/shortlists')
      .set('Authorization', `Bearer ${clubBToken}`)
      .expect(403);
  });

  it('prevents Club B from reading Club A shortlists, scouting reports, or pipeline entries via its own workspace', async () => {
    const shortlistsRes = await request(app.getHttpServer())
      .get('/api/v1/scouting/shortlists')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(200);

    expect(Array.isArray(shortlistsRes.body)).toBe(true);
    expect(
      (shortlistsRes.body as Array<{ id: string }>).some(
        (s) => s.id === clubAShortlistId,
      ),
    ).toBe(false);

    const reportsRes = await request(app.getHttpServer())
      .get('/api/v1/scouting/reports')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(200);

    expect(Array.isArray(reportsRes.body)).toBe(true);
    expect(
      (reportsRes.body as Array<{ id: string }>).some(
        (r) => r.id === clubAReportId,
      ),
    ).toBe(false);

    const pipelineRes = await request(app.getHttpServer())
      .get('/api/v1/scouting/pipeline')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(200);

    expect(Array.isArray(pipelineRes.body)).toBe(true);
    expect(
      (pipelineRes.body as Array<{ id: string }>).some(
        (p) => p.id === clubAPipelineId,
      ),
    ).toBe(false);
  });

  it('returns 404 Not Found when Club B attempts to modify or delete Club A resources using Club B workspace header', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/scouting/shortlists/${clubAShortlistId}/players`)
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .send({ playerId: testPlayerId, priority: 'LOW' })
      .expect(404);

    await request(app.getHttpServer())
      .delete(
        `/api/v1/scouting/shortlists/${clubAShortlistId}/players/${testPlayerId}`,
      )
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(404);

    await request(app.getHttpServer())
      .patch(`/api/v1/scouting/pipeline/${clubAPipelineId}/stage`)
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .send({ stage: 'REJECTED' })
      .expect(404);
  });

  it('preserves Club A private resources intact after cross-tenant attempts', async () => {
    const shortlistsRes = await request(app.getHttpServer())
      .get('/api/v1/scouting/shortlists')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(200);

    const clubAShortlist = (
      shortlistsRes.body as Array<{
        id: string;
        players: Array<{ playerId: string }>;
      }>
    ).find((s) => s.id === clubAShortlistId);

    expect(clubAShortlist).toBeDefined();
    expect(
      clubAShortlist?.players.some((p) => p.playerId === testPlayerId),
    ).toBe(true);

    const reportsRes = await request(app.getHttpServer())
      .get('/api/v1/scouting/reports')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(200);

    expect(
      (reportsRes.body as Array<{ id: string }>).some(
        (r) => r.id === clubAReportId,
      ),
    ).toBe(true);
  });

  it('isolates AI Assistant workspace queries between Club A and Club B', async () => {
    // Spoofing Club A x-workspace-id as Club B is rejected with 403 Forbidden
    await request(app.getHttpServer())
      .post('/api/v1/assistant/chat')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({ message: 'Show our shortlists', locale: 'en' })
      .expect(403);

    // Querying as Club B using Club B workspace returns zero Club A shortlist/report data
    const clubBChatRes = await request(app.getHttpServer())
      .post('/api/v1/assistant/chat')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .send({ message: 'Show our shortlists', locale: 'en' })
      .expect(201);

    const clubBChat = clubBChatRes.body as {
      reply: string;
      referencedPlayers: unknown[];
      mode: string;
    };
    expect(clubBChat.reply).not.toContain(`Club A Priority Targets ${uniqueSuffix}`);
    expect(clubBChat.referencedPlayers).toHaveLength(0);
  });

  it('strictly isolates GET /api/v1/workspaces/analytics reports and assignments between Club A and Club B', async () => {
    // Create and complete a scouting assignment inside Club A
    const assignmentRes = await request(app.getHttpServer())
      .post('/api/v1/scouting/assignments')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        playerId: testPlayerId,
        assignedToUserId: clubAUserId,
        title: `Club A Live Match Assignment ${uniqueSuffix}`,
        priority: 'HIGH',
      })
      .expect(201);

    const clubAAssignmentId = (assignmentRes.body as { id: string }).id;
    expect(clubAAssignmentId).toBeTruthy();

    await request(app.getHttpServer())
      .patch(`/api/v1/scouting/assignments/${clubAAssignmentId}/status`)
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({ status: 'COMPLETED' })
      .expect(200);

    // Club B spoofing Club A x-workspace-id on analytics is blocked with 403 Forbidden
    await request(app.getHttpServer())
      .get('/api/v1/workspaces/analytics')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(403);

    // Club A analytics reflect Club A's report, completed assignment, and pipeline stage
    const clubAAnalyticsRes = await request(app.getHttpServer())
      .get('/api/v1/workspaces/analytics')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(200);

    const clubAAnalytics = clubAAnalyticsRes.body as {
      workspaceId: string;
      summary: {
        totalReports: number;
        completedAssignments: number;
        activeAssignments: number;
        completionRate: number;
        activePipelinePlayers: number;
        signedPlayers: number;
      };
      scoutPerformance: Array<{
        userId: string;
        reportsWritten: number;
        assignmentsTotal: number;
        assignmentsCompleted: number;
        completionRate: number;
      }>;
      pipelineFunnel: Record<string, number>;
      recommendations: {
        counts: Record<string, number>;
        avgTechnical: number | null;
        avgTactical: number | null;
        avgPhysical: number | null;
        avgMental: number | null;
      };
      monthlyVelocity: Array<{
        month: string;
        reportsCount: number;
        completedAssignmentsCount: number;
      }>;
    };

    expect(clubAAnalytics.workspaceId).toBe(clubAWorkspaceId);
    expect(clubAAnalytics.summary.totalReports).toBe(1);
    expect(clubAAnalytics.summary.completedAssignments).toBe(1);
    expect(clubAAnalytics.summary.activeAssignments).toBe(0);
    expect(clubAAnalytics.summary.completionRate).toBe(100);
    expect(clubAAnalytics.summary.activePipelinePlayers).toBe(1);
    expect(clubAAnalytics.pipelineFunnel.SCOUTING).toBe(1);
    expect(clubAAnalytics.recommendations.counts.SHORTLIST).toBe(1);
    expect(clubAAnalytics.recommendations.avgTechnical).toBe(8);
    expect(clubAAnalytics.scoutPerformance).toHaveLength(1);
    expect(clubAAnalytics.scoutPerformance[0]).toEqual(
      expect.objectContaining({
        userId: clubAUserId,
        reportsWritten: 1,
        assignmentsTotal: 1,
        assignmentsCompleted: 1,
        completionRate: 100,
      }),
    );
    expect(clubAAnalytics.monthlyVelocity).toHaveLength(6);
    expect(
      clubAAnalytics.monthlyVelocity.some(
        (m) => m.reportsCount >= 1 && m.completedAssignmentsCount >= 1,
      ),
    ).toBe(true);

    // Club B analytics show strictly 0 Club A reports/assignments/pipeline entries
    const clubBAnalyticsRes = await request(app.getHttpServer())
      .get('/api/v1/workspaces/analytics')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(200);

    const clubBAnalytics = clubBAnalyticsRes.body as typeof clubAAnalytics;
    expect(clubBAnalytics.workspaceId).toBe(clubBWorkspaceId);
    expect(clubBAnalytics.summary).toEqual({
      totalReports: 0,
      completedAssignments: 0,
      activeAssignments: 0,
      completionRate: 0,
      activePipelinePlayers: 0,
      signedPlayers: 0,
    });
    expect(clubBAnalytics.pipelineFunnel.SCOUTING).toBe(0);
    expect(clubBAnalytics.recommendations).toEqual({
      counts: {
        WATCH: 0,
        SHORTLIST: 0,
        RECOMMEND: 0,
        REJECT: 0,
      },
      avgTechnical: null,
      avgTactical: null,
      avgPhysical: null,
      avgMental: null,
    });
    expect(clubBAnalytics.scoutPerformance).toHaveLength(1);
    expect(clubBAnalytics.scoutPerformance[0].userId).toBe(clubBUserId);
    expect(clubBAnalytics.scoutPerformance[0].reportsWritten).toBe(0);
    expect(clubBAnalytics.scoutPerformance[0].assignmentsTotal).toBe(0);
    expect(
      clubBAnalytics.monthlyVelocity.every(
        (m) => m.reportsCount === 0 && m.completedAssignmentsCount === 0,
      ),
    ).toBe(true);
  });

  it('strictly isolates match scouting logs between Club A and Club B on list and delete', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/scouting/match-logs')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        playerId: testPlayerId,
        opponent: `USM Alger ${uniqueSuffix}`,
        competition: 'Algerian Ligue Professionnelle 1',
        matchDate: '2026-11-22T18:00:00Z',
        venue: 'AWAY',
        scoutingMode: 'LIVE_STADIUM',
        minutesPlayed: 88,
        startedMatch: true,
        matchRating: 8.4,
        tacticalNotes: 'Club A private live match observation log.',
      })
      .expect(201);

    const clubALog = createRes.body as {
      id: string;
      workspaceId: string;
      playerId: string;
      scoutUserId: string;
      opponent: string;
      player: { id: string; fullName: string; clubName: string | null };
      scout: { id: string; fullName: string };
    };
    expect(clubALog.id).toBeTruthy();
    expect(clubALog.workspaceId).toBe(clubAWorkspaceId);
    expect(clubALog.player.id).toBe(testPlayerId);
    expect(clubALog.scout.id).toBe(clubAUserId);

    // Club B spoofing Club A header is blocked with 403
    await request(app.getHttpServer())
      .get('/api/v1/scouting/match-logs')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/v1/scouting/match-logs/${clubALog.id}`)
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(403);

    // Club B listing with its own workspace cannot see Club A's match log
    const clubBListRes = await request(app.getHttpServer())
      .get('/api/v1/scouting/match-logs')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(200);

    expect(Array.isArray(clubBListRes.body)).toBe(true);
    expect(
      (clubBListRes.body as Array<{ id: string }>).some(
        (l) => l.id === clubALog.id,
      ),
    ).toBe(false);

    // Club B attempting to delete Club A's match log under Club B workspace returns 404 Not Found
    await request(app.getHttpServer())
      .delete(`/api/v1/scouting/match-logs/${clubALog.id}`)
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(404);

    // Club A still sees its match log when filtering by playerId and can delete it
    const clubAListRes = await request(app.getHttpServer())
      .get(`/api/v1/scouting/match-logs?playerId=${encodeURIComponent(testPlayerId)}`)
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(200);

    expect(
      (clubAListRes.body as Array<{ id: string }>).some(
        (l) => l.id === clubALog.id,
      ),
    ).toBe(true);

    await request(app.getHttpServer())
      .delete(`/api/v1/scouting/match-logs/${clubALog.id}`)
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(200);
  });

  it('prevents Club B from exporting Club A shortlist CSV and streams UTF-8 BOM CSV to Club A', async () => {
    // Spoofing Club A workspace header is rejected with 403 Forbidden
    await request(app.getHttpServer())
      .get(`/api/v1/scouting/shortlists/${clubAShortlistId}/export/csv`)
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(403);

    // Querying with Club B's own workspace cannot access Club A's shortlist (404 Not Found)
    await request(app.getHttpServer())
      .get(`/api/v1/scouting/shortlists/${clubAShortlistId}/export/csv`)
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(404);

    // Club A successfully exports its own shortlist CSV with UTF-8 BOM & columns
    const exportRes = await request(app.getHttpServer())
      .get(`/api/v1/scouting/shortlists/${clubAShortlistId}/export/csv`)
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(200);

    expect(exportRes.headers['content-type']).toContain('text/csv');
    expect(exportRes.headers['content-disposition']).toContain(
      `scoutiq-shortlist-${clubAShortlistId}.csv`,
    );
    expect(exportRes.text.startsWith('\uFEFFFull Name,Age,Nationality,')).toBe(
      true,
    );
    expect(exportRes.text).toContain('Club A private recruitment note');
  });

  it('rejects SCOUT with 403 on PATCH /api/v1/workspaces/current while allowing CLUB_ADMIN and supports PATCH /api/v1/auth/profile', async () => {
    const scoutEmail = `club-a-scout-${uniqueSuffix}@scoutiq.test`;
    const scoutTempPassword = 'ScoutPassword123!';

    const addMemberRes = await request(app.getHttpServer())
      .post('/api/v1/workspaces/members')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        email: scoutEmail,
        fullName: 'Club A Field Scout',
        role: 'SCOUT',
        temporaryPassword: scoutTempPassword,
      })
      .expect(201);

    const scoutUserId = (addMemberRes.body as { userId: string }).userId;
    extraCleanupUserIds.push(scoutUserId);

    const scoutLoginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: scoutEmail, password: scoutTempPassword })
      .expect(200);

    const scoutToken = (scoutLoginRes.body as { accessToken: string })
      .accessToken;

    // SCOUT cannot update workspace profile settings -> 403 Forbidden
    await request(app.getHttpServer())
      .patch('/api/v1/workspaces/current')
      .set('Authorization', `Bearer ${scoutToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        name: 'Unauthorized Rename',
        country: 'Algeria',
        league: 'Ligue Pro 1',
      })
      .expect(403);

    // CLUB_ADMIN succeeds updating name, country, and league -> 200 OK
    const updatedName = `Club A Updated FC ${uniqueSuffix}`;
    const workspaceUpdateRes = await request(app.getHttpServer())
      .patch('/api/v1/workspaces/current')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        name: updatedName,
        country: 'Algeria',
        league: 'Algerian Ligue Professionnelle 1',
      })
      .expect(200);

    expect(workspaceUpdateRes.body).toEqual(
      expect.objectContaining({
        id: clubAWorkspaceId,
        name: updatedName,
        country: 'Algeria',
        league: 'Algerian Ligue Professionnelle 1',
      }),
    );

    // Authenticated user can update personal fullName and password via PATCH /api/v1/auth/profile
    const newScoutPassword = 'NewScoutPassword456!';
    const profileRes = await request(app.getHttpServer())
      .patch('/api/v1/auth/profile')
      .set('Authorization', `Bearer ${scoutToken}`)
      .send({
        fullName: 'Club A Senior Field Scout',
        currentPassword: scoutTempPassword,
        newPassword: newScoutPassword,
      })
      .expect(200);

    expect(
      (profileRes.body as { fullName: string }).fullName,
    ).toBe('Club A Senior Field Scout');

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: scoutEmail, password: newScoutPassword })
      .expect(200);
  });

  it('enforces Hybrid Multi-Tenant Player scope: Global players visible to both clubs while Club A private players are hidden from Club B and its AI Assistant', async () => {
    // 1. Global player (workspaceId = null) is visible to BOTH Club A and Club B
    const [globalForA, globalForB] = await Promise.all([
      request(app.getHttpServer())
        .get(`/api/v1/players/${testPlayerId}`)
        .set('Authorization', `Bearer ${clubAToken}`)
        .set('x-workspace-id', clubAWorkspaceId)
        .expect(200),
      request(app.getHttpServer())
        .get(`/api/v1/players/${testPlayerId}`)
        .set('Authorization', `Bearer ${clubBToken}`)
        .set('x-workspace-id', clubBWorkspaceId)
        .expect(200),
    ]);

    expect((globalForA.body as { id: string; scope: string }).id).toBe(
      testPlayerId,
    );
    expect((globalForA.body as { scope: string }).scope).toBe(
      'GLOBAL_CATALOG',
    );
    expect((globalForB.body as { id: string; scope: string }).id).toBe(
      testPlayerId,
    );
    expect((globalForB.body as { scope: string }).scope).toBe(
      'GLOBAL_CATALOG',
    );

    // 2. Club A imports a private player via CSV ingestion (POST /api/v1/imports/players)
    const privatePlayerName = `ClubA Private Prospect ${uniqueSuffix}`;
    const importRes = await request(app.getHttpServer())
      .post('/api/v1/imports/players')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        dataSource: 'CLUB_A_INTERNAL_CSV',
        isSynthetic: true,
        records: [
          {
            fullName: privatePlayerName,
            age: 20,
            nationality: 'Algeria',
            primaryPosition: 'CM',
            clubName: 'Paradou AC',
            competitionName: 'Algerian Ligue Professionnelle 1',
            seasonLabel: '2025/2026',
            appearances: 18,
            starts: 16,
            minutesPlayed: 1350,
            goals: 4,
            assists: 5,
            xg: 3.1,
            xa: 4.2,
            progressivePasses: 98,
            progressiveCarries: 52,
            tacklesWon: 29,
            interceptions: 24,
            aerialsWon: 18,
            aerialsTotal: 30,
            pressures: 260,
          },
        ],
      })
      .expect(201);

    expect((importRes.body as { createdPlayers: number }).createdPlayers).toBe(
      1,
    );

    const createdPrivate = await prisma.player.findFirst({
      where: {
        workspaceId: clubAWorkspaceId,
        fullName: privatePlayerName,
      },
      select: { id: true, workspaceId: true },
    });
    expect(createdPrivate).toBeTruthy();
    expect(createdPrivate?.workspaceId).toBe(clubAWorkspaceId);
    const privatePlayerId = createdPrivate!.id;

    // 3. Club A sees the private player in Players list (ALL & PRIVATE), Discovery, Profile, and AI Assistant
    const clubAPrivateList = await request(app.getHttpServer())
      .get(
        `/api/v1/players?scope=PRIVATE&search=${encodeURIComponent(privatePlayerName)}`,
      )
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(200);

    const clubARows = (
      clubAPrivateList.body as {
        data: Array<{ id: string; scope: string; workspaceId: string | null }>;
      }
    ).data;
    expect(clubARows.some((p) => p.id === privatePlayerId)).toBe(true);
    expect(clubARows[0].scope).toBe('CLUB_PRIVATE');
    expect(clubARows[0].workspaceId).toBe(clubAWorkspaceId);

    const clubAProfileRes = await request(app.getHttpServer())
      .get(`/api/v1/players/${privatePlayerId}`)
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(200);
    expect((clubAProfileRes.body as { scope: string }).scope).toBe(
      'CLUB_PRIVATE',
    );

    const clubAAiRes = await request(app.getHttpServer())
      .post('/api/v1/assistant/chat')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        message: `Summarize ${privatePlayerName}`,
        locale: 'en',
      })
      .expect(201);

    const clubAAiBody = clubAAiRes.body as {
      reply: string;
      referencedPlayers: Array<{ id: string; scope?: string }>;
    };
    expect(clubAAiBody.reply).toContain(privatePlayerName);
    expect(
      clubAAiBody.referencedPlayers.some(
        (p) => p.id === privatePlayerId && p.scope === 'CLUB_PRIVATE',
      ),
    ).toBe(true);

    // 4. Club B CANNOT see Club A's private player anywhere (404/excluded) or via AI Assistant
    const clubBListRes = await request(app.getHttpServer())
      .get(`/api/v1/players?search=${encodeURIComponent(privatePlayerName)}`)
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(200);

    expect(
      (clubBListRes.body as { data: Array<{ id: string }> }).data,
    ).toHaveLength(0);

    const clubBPrivateFilterRes = await request(app.getHttpServer())
      .get('/api/v1/players?scope=PRIVATE')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(200);

    expect(
      (clubBPrivateFilterRes.body as { data: Array<{ id: string }> }).data.some(
        (p) => p.id === privatePlayerId,
      ),
    ).toBe(false);

    await request(app.getHttpServer())
      .get(`/api/v1/players/${privatePlayerId}`)
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(404);

    await request(app.getHttpServer())
      .get(
        `/api/v1/players/compare?ids=${encodeURIComponent(`${testPlayerId},${privatePlayerId}`)}`,
      )
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(404);

    await request(app.getHttpServer())
      .get(`/api/v1/players/${privatePlayerId}/export/pdf`)
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(404);

    const clubBAiRes = await request(app.getHttpServer())
      .post('/api/v1/assistant/chat')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .send({
        message: `Tell me about ${privatePlayerName}`,
        locale: 'en',
      })
      .expect(201);

    const clubBAiBody = clubBAiRes.body as {
      reply: string;
      referencedPlayers: Array<{ id: string; fullName: string }>;
    };
    expect(
      clubBAiBody.referencedPlayers.some((p) => p.id === privatePlayerId),
    ).toBe(false);
    expect(clubBAiBody.reply).not.toContain(privatePlayerName);
  });

  it('strictly isolates live match scorecards and tactical lineups per workspace', async () => {
    // 1. Club A creates a live match scorecard for testPlayerId
    const scorecardRes = await request(app.getHttpServer())
      .post('/api/v1/scouting/scorecards')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        playerId: testPlayerId,
        matchTitle: 'Club A Live Cup Tie',
        opponent: 'Rival FC',
        matchDate: '2026-11-27',
        minutesObserved: 78,
        technicalRating: 8,
        tacticalRating: 7,
        physicalRating: 9,
        mentalRating: 8,
        strengths: 'Press Resistant, Transition Pace',
        weaknesses: 'Late Tracking Back',
        verdict: 'SIGN',
      })
      .expect(201);

    const scorecard = scorecardRes.body as {
      id: string;
      workspaceId: string;
      overallRating: number;
      verdict: string;
    };
    expect(scorecard.workspaceId).toBe(clubAWorkspaceId);
    expect(scorecard.overallRating).toBe(8);
    expect(scorecard.verdict).toBe('SIGN');

    // Club A sees the scorecard when filtering by playerId
    const clubAScorecardsRes = await request(app.getHttpServer())
      .get(`/api/v1/scouting/scorecards?playerId=${encodeURIComponent(testPlayerId)}`)
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .expect(200);

    expect(
      (clubAScorecardsRes.body as Array<{ id: string }>).some(
        (s) => s.id === scorecard.id,
      ),
    ).toBe(true);

    // Club B cannot see Club A's scorecard
    const clubBScorecardsRes = await request(app.getHttpServer())
      .get(`/api/v1/scouting/scorecards?playerId=${encodeURIComponent(testPlayerId)}`)
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(200);

    expect(
      (clubBScorecardsRes.body as Array<{ id: string }>).some(
        (s) => s.id === scorecard.id,
      ),
    ).toBe(false);

    // 2. Club A creates a private player and assigns it into a saved tactical lineup
    const privateLineupPlayerRes = await request(app.getHttpServer())
      .post('/api/v1/players')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        fullName: `Club A Lineup Prospect ${uniqueSuffix}`,
        primaryPosition: 'ST',
        nationality: 'Algeria',
        marketValueEur: 1200000,
      })
      .expect(201);

    const privateLineupPlayerId = (privateLineupPlayerRes.body as { id: string }).id;

    const lineupRes = await request(app.getHttpServer())
      .post('/api/v1/scouting/lineups')
      .set('Authorization', `Bearer ${clubAToken}`)
      .set('x-workspace-id', clubAWorkspaceId)
      .send({
        name: `Club A 4-3-3 Blueprint ${uniqueSuffix}`,
        formation: '4-3-3',
        slots: {
          ST: {
            primaryPlayerId: privateLineupPlayerId,
            backupPlayerId: testPlayerId,
          },
        },
      })
      .expect(201);

    const lineup = lineupRes.body as {
      id: string;
      workspaceId: string;
      formation: string;
      slots: Record<
        string,
        {
          primaryPlayerId: string | null;
          backupPlayerId: string | null;
        }
      >;
    };
    expect(lineup.workspaceId).toBe(clubAWorkspaceId);
    expect(lineup.formation).toBe('4-3-3');
    expect(lineup.slots.ST?.primaryPlayerId).toBe(privateLineupPlayerId);
    expect(lineup.slots.ST?.backupPlayerId).toBe(testPlayerId);

    // Club B cannot list Club A's tactical lineup
    const clubBLineupsRes = await request(app.getHttpServer())
      .get('/api/v1/scouting/lineups')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .expect(200);

    expect(
      (clubBLineupsRes.body as Array<{ id: string }>).some(
        (l) => l.id === lineup.id,
      ),
    ).toBe(false);

    // Club B cannot save a tactical lineup referencing Club A's private player
    await request(app.getHttpServer())
      .post('/api/v1/scouting/lineups')
      .set('Authorization', `Bearer ${clubBToken}`)
      .set('x-workspace-id', clubBWorkspaceId)
      .send({
        name: 'Cross-Tenant Attempt XI',
        formation: '4-2-3-1',
        slots: {
          ST: { primaryPlayerId: privateLineupPlayerId, backupPlayerId: null },
        },
      })
      .expect(404);
  });
});
