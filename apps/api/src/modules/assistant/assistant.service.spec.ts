import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { AssistantService } from './assistant.service.js';

const generateContentMock = vi.fn();

vi.mock('@google/genai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@google/genai')>();
  return {
    ...actual,
    GoogleGenAI: vi.fn().mockImplementation(function MockGoogleGenAI() {
      return {
        models: {
          generateContent: generateContentMock,
        },
      };
    }),
  };
});

function createMockPrisma() {
  return {
    player: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
    shortlist: {
      findMany: vi.fn(),
    },
    pipelineEntry: {
      findMany: vi.fn(),
    },
  } as unknown as PrismaService;
}

describe('AssistantService', () => {
  const originalGeminiKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    delete process.env.GEMINI_API_KEY;
    generateContentMock.mockReset();
  });

  afterEach(() => {
    if (originalGeminiKey !== undefined) {
      process.env.GEMINI_API_KEY = originalGeminiKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
  });

  it('uses local-fallback cleanly when GEMINI_API_KEY is unset and flags SYNTHETIC records', async () => {
    const prisma = createMockPrisma();
    (prisma.player.findMany as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce([]) // direct name check
      .mockResolvedValueOnce([
        {
          id: 'player_1',
          fullName: 'Yacine Benali',
          primaryPosition: 'CDM',
          secondaryPositions: ['CM'],
          nationality: 'Algeria',
          dateOfBirth: new Date('2004-03-10T00:00:00Z'),
          isSynthetic: true,
          dataSource: 'SYNTHETIC_DEMO_SEED',
          currentClub: {
            name: 'MC Alger',
            competition: { name: 'Ligue Professionnelle 1' },
          },
          seasonStats: [
            {
              scoutIqRating: 82.4,
              minutesPlayed: 1620,
              goals: 2,
              assists: 4,
              per90Metrics: { tacklesWonPer90: 2.3 },
              percentiles: { tacklesWonPer90: 84 },
              sampleSizeSufficient: true,
            },
          ],
        },
      ]);

    const service = new AssistantService(prisma);
    const res = await service.chat('ws_123', {
      message: 'Find U23 CDM players with at least 900 minutes',
      locale: 'en',
    });

    expect(res.mode).toBe('local-fallback');
    expect(res.reply).toContain('Yacine Benali');
    expect(res.reply).toContain('[SYNTHETIC]');
    expect(res.referencedPlayers).toHaveLength(1);
    expect(res.referencedPlayers[0]).toMatchObject({
      id: 'player_1',
      fullName: 'Yacine Benali',
      primaryPosition: 'CDM',
      clubName: 'MC Alger',
      scoutIqRating: 82.4,
      isSynthetic: true,
    });
  });

  it('scopes workspace shortlist queries strictly by workspaceId in local-fallback (fr)', async () => {
    const prisma = createMockPrisma();
    const shortlistFindManyMock = vi.fn().mockResolvedValue([
      {
        id: 'sl_1',
        name: 'Milieux U23',
        description: null,
        priority: 'HIGH',
        players: [],
      },
    ]);
    prisma.shortlist.findMany = shortlistFindManyMock;

    const service = new AssistantService(prisma);
    const res = await service.chat('ws_club_a', {
      message: 'Quelles sont nos shortlists actuelles ?',
      locale: 'fr',
    });

    expect(res.mode).toBe('local-fallback');
    expect(res.reply).toContain('Milieux U23');
    expect(shortlistFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { workspaceId: 'ws_club_a' },
      }),
    );
  });

  it('executes grounded Gemini tool-calling loop and returns mode=gemini-free', async () => {
    process.env.GEMINI_API_KEY = 'test-free-gemini-key';
    const prisma = createMockPrisma();
    const pipelineFindManyMock = vi.fn().mockResolvedValue([
      {
        stage: 'NEGOTIATION',
        priority: 'HIGH',
        notes: 'Agent call scheduled',
        assignedScout: { fullName: 'Karim Scout' },
        player: {
          id: 'player_9',
          fullName: 'Amine Rahmani',
          primaryPosition: 'RW',
          dateOfBirth: new Date('2003-05-01T00:00:00Z'),
          isSynthetic: true,
          currentClub: { name: 'CR Belouizdad' },
          seasonStats: [{ scoutIqRating: 85.1 }],
        },
      },
    ]);
    prisma.pipelineEntry.findMany = pipelineFindManyMock;

    generateContentMock
      .mockResolvedValueOnce({
        functionCalls: [
          {
            id: 'call_1',
            name: 'get_workspace_pipeline',
            args: {},
          },
        ],
        candidates: [
          {
            content: {
              role: 'model',
              parts: [
                {
                  functionCall: {
                    id: 'call_1',
                    name: 'get_workspace_pipeline',
                    args: {},
                  },
                },
              ],
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        functionCalls: [],
        text: 'Amine Rahmani (CR Belouizdad, RW, ScoutIQ 85.1, SYNTHETIC) is currently in NEGOTIATION.',
      });

    const service = new AssistantService(prisma);
    const res = await service.chat('ws_club_a', {
      message: 'Who is in negotiation in our pipeline?',
      locale: 'en',
    });

    expect(res.mode).toBe('gemini-free');
    expect(res.reply).toContain('Amine Rahmani');
    expect(res.referencedPlayers).toHaveLength(1);
    expect(pipelineFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { workspaceId: 'ws_club_a' },
      }),
    );
    expect(generateContentMock).toHaveBeenCalledTimes(2);
  });

  it('falls back gracefully to local-fallback in Arabic when Gemini is rate-limited (429)', async () => {
    process.env.GEMINI_API_KEY = 'test-rate-limited-key';
    const prisma = createMockPrisma();
    const pipelineFindManyMock = vi.fn().mockResolvedValue([]);
    prisma.pipelineEntry.findMany = pipelineFindManyMock;

    generateContentMock.mockRejectedValueOnce(new Error('429 Too Many Requests'));

    const service = new AssistantService(prisma);
    const res = await service.chat('ws_club_b', {
      message: 'ما هي حالة مسار التعاقدات؟',
      locale: 'ar',
    });

    expect(res.mode).toBe('local-fallback');
    expect(res.reply).toContain('مسار التعاقدات');
    expect(pipelineFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { workspaceId: 'ws_club_b' },
      }),
    );
  });
});
