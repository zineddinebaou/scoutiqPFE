import {
  type ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthenticatedRequest } from '../types/auth.types.js';
import { WorkspaceGuard } from './workspace.guard.js';

function createHttpContext(request: Partial<AuthenticatedRequest>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('WorkspaceGuard', () => {
  const findUniqueMock = vi.fn();
  const prismaMock = {
    workspaceMember: {
      findUnique: findUniqueMock,
    },
  } as unknown as PrismaService;

  const guard = new WorkspaceGuard(prismaMock);

  beforeEach(() => {
    findUniqueMock.mockReset();
  });

  it('throws UnauthorizedException if user context is missing', async () => {
    const ctx = createHttpContext({ headers: { 'x-workspace-id': 'ws-1' } });
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('throws ForbiddenException when x-workspace-id header is missing', async () => {
    const ctx = createHttpContext({
      user: {
        id: 'user-1',
        email: 'director@club.dz',
        fullName: 'Director',
        preferredLocale: 'en',
        isActive: true,
      },
      headers: {},
    });

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it('throws ForbiddenException when user is not a member of the workspace', async () => {
    findUniqueMock.mockResolvedValue(null);
    const ctx = createHttpContext({
      user: {
        id: 'user-1',
        email: 'director@club.dz',
        fullName: 'Director',
        preferredLocale: 'en',
        isActive: true,
      },
      headers: { 'x-workspace-id': 'ws-other' },
    });

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
    expect(findUniqueMock).toHaveBeenCalledWith({
      where: {
        workspaceId_userId: {
          workspaceId: 'ws-other',
          userId: 'user-1',
        },
      },
      include: {
        workspace: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });
  });

  it('attaches workspaceMember and returns true for an authorized member', async () => {
    findUniqueMock.mockResolvedValue({
      id: 'mem-1',
      workspaceId: 'ws-1',
      userId: 'user-1',
      role: WorkspaceRole.CLUB_ADMIN,
      workspace: {
        id: 'ws-1',
        name: 'MC Alger Scouting',
        slug: 'mc-alger-scouting',
      },
    });

    const request: Partial<AuthenticatedRequest> = {
      user: {
        id: 'user-1',
        email: 'director@club.dz',
        fullName: 'Director',
        preferredLocale: 'en',
        isActive: true,
      },
      headers: { 'x-workspace-id': 'ws-1' },
    };

    const allowed = await guard.canActivate(createHttpContext(request));
    expect(allowed).toBe(true);
    expect(request.workspaceMember).toEqual({
      id: 'mem-1',
      workspaceId: 'ws-1',
      userId: 'user-1',
      role: WorkspaceRole.CLUB_ADMIN,
      workspace: {
        id: 'ws-1',
        name: 'MC Alger Scouting',
        slug: 'mc-alger-scouting',
      },
    });
  });
});
