import { vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { ActivityService } from './activity.service.js';

describe('ActivityService (Workspace Isolation & Read Tracking)', () => {
  const findManyMock = vi.fn();
  const countMock = vi.fn();
  const createMock = vi.fn();
  const executeRawMock = vi.fn();

  const prismaMock = {
    workspaceActivity: {
      findMany: findManyMock,
      count: countMock,
      create: createMock,
    },
    $executeRaw: executeRawMock,
  } as unknown as PrismaService;

  const service = new ActivityService(prismaMock);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('scopes listRecent strictly by workspaceId and derives per-user isRead flags', async () => {
    findManyMock.mockResolvedValue([
      {
        id: 'act-1',
        workspaceId: 'ws-a',
        actionType: 'REPORT_CREATED',
        entityTitle: 'Yacine Benkhelifa',
        entityLink: '/players/seed-player-09?tab=reports',
        metadata: null,
        readByUserIds: ['usr-1'],
        createdAt: new Date('2026-11-26T01:00:00Z'),
        actor: { id: 'usr-2', fullName: 'Head Scout', email: 'hs@club.dz' },
      },
      {
        id: 'act-2',
        workspaceId: 'ws-a',
        actionType: 'MEMBER_ADDED',
        entityTitle: 'Karim Scout',
        entityLink: '/team',
        metadata: null,
        readByUserIds: [],
        createdAt: new Date('2026-11-26T02:00:00Z'),
        actor: { id: 'usr-1', fullName: 'Club Admin', email: 'admin@club.dz' },
      },
    ]);
    countMock.mockResolvedValue(1);

    const res = await service.listRecent('ws-a', 'usr-1');

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { workspaceId: 'ws-a' },
      }),
    );
    expect(countMock).toHaveBeenCalledWith({
      where: {
        workspaceId: 'ws-a',
        NOT: { readByUserIds: { has: 'usr-1' } },
      },
    });
    expect(res.unreadCount).toBe(1);
    expect(res.items.map((item) => item.isRead)).toEqual([true, false]);
  });
});
