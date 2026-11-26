import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { WorkspaceRole } from '@prisma/client';
import bcrypt from 'bcrypt';
import { vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const userFindUniqueMock = vi.fn();
  const userUpdateMock = vi.fn();
  const transactionMock = vi.fn();
  const signAsyncMock = vi.fn();

  const prismaMock = {
    user: {
      findUnique: userFindUniqueMock,
      update: userUpdateMock,
    },
    $transaction: transactionMock,
  } as unknown as PrismaService;

  const jwtMock = {
    signAsync: signAsyncMock,
  } as unknown as JwtService;

  const authService = new AuthService(prismaMock, jwtMock);

  beforeEach(() => {
    userFindUniqueMock.mockReset();
    userUpdateMock.mockReset();
    transactionMock.mockReset();
    signAsyncMock.mockReset();
  });

  it('registers a new user, workspace, and CLUB_ADMIN membership inside a transaction', async () => {
    userFindUniqueMock.mockResolvedValue(null);
    signAsyncMock.mockResolvedValue('signed.jwt.token');

    const txUserCreate = vi.fn().mockResolvedValue({
      id: 'usr-1',
      email: 'director@paradou.dz',
      fullName: 'Karim Benali',
      preferredLocale: 'fr',
      isActive: true,
    });
    const txWorkspaceCreate = vi.fn().mockResolvedValue({
      id: 'ws-1',
      name: 'Paradou AC',
      slug: 'paradou-ac-abc123',
      country: null,
      isSynthetic: false,
    });
    const txMemberCreate = vi.fn().mockResolvedValue({
      role: WorkspaceRole.CLUB_ADMIN,
    });
    const txPlanFindUnique = vi.fn().mockResolvedValue({ id: 'plan-starter' });
    const txSubscriptionCreate = vi.fn().mockResolvedValue({ id: 'sub-1' });

    transactionMock.mockImplementation(
      async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          user: { create: txUserCreate },
          workspace: { create: txWorkspaceCreate },
          workspaceMember: { create: txMemberCreate },
          subscriptionPlan: { findUnique: txPlanFindUnique },
          subscription: { create: txSubscriptionCreate },
        }),
    );

    const res = await authService.register({
      email: 'Director@Paradou.dz',
      password: 'StrongPassword123',
      fullName: 'Karim Benali',
      clubName: 'Paradou AC',
      preferredLocale: 'fr',
    });

    expect(res.accessToken).toBe('signed.jwt.token');
    expect(res.user.email).toBe('director@paradou.dz');
    expect(res.workspaces).toHaveLength(1);
    expect(res.workspaces[0].role).toBe(WorkspaceRole.CLUB_ADMIN);

    const createdUserData = txUserCreate.mock.calls[0][0].data;
    expect(createdUserData.passwordHash).not.toBe('StrongPassword123');
    expect(
      await bcrypt.compare('StrongPassword123', createdUserData.passwordHash),
    ).toBe(true);
    expect(txMemberCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          role: WorkspaceRole.CLUB_ADMIN,
        }),
      }),
    );
  });

  it('throws ConflictException when registering an existing email', async () => {
    userFindUniqueMock.mockResolvedValue({ id: 'existing-user' });

    await expect(
      authService.register({
        email: 'director@paradou.dz',
        password: 'StrongPassword123',
        fullName: 'Karim Benali',
        clubName: 'Paradou AC',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in with valid credentials and omits passwordHash', async () => {
    const passwordHash = await bcrypt.hash('ValidPass99!', 10);
    userFindUniqueMock.mockResolvedValue({
      id: 'usr-1',
      email: 'scout@mca.dz',
      passwordHash,
      fullName: 'Mourad Ziane',
      preferredLocale: 'en',
      isActive: true,
      memberships: [
        {
          role: WorkspaceRole.HEAD_SCOUT,
          workspace: {
            id: 'ws-2',
            name: 'MC Alger',
            slug: 'mc-alger-123456',
            country: 'Algeria',
            isSynthetic: false,
          },
        },
      ],
    });
    signAsyncMock.mockResolvedValue('login.jwt.token');

    const res = await authService.login({
      email: 'scout@mca.dz',
      password: 'ValidPass99!',
    });

    expect(res.accessToken).toBe('login.jwt.token');
    expect(res.user).not.toHaveProperty('passwordHash');
    expect(res.workspaces[0].role).toBe(WorkspaceRole.HEAD_SCOUT);
  });

  it('throws UnauthorizedException when password is invalid', async () => {
    const passwordHash = await bcrypt.hash('ValidPass99!', 10);
    userFindUniqueMock.mockResolvedValue({
      id: 'usr-1',
      email: 'scout@mca.dz',
      passwordHash,
      fullName: 'Mourad Ziane',
      preferredLocale: 'en',
      isActive: true,
      memberships: [],
    });

    await expect(
      authService.login({
        email: 'scout@mca.dz',
        password: 'WrongPassword',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('verifies currentPassword before hashing newPassword on updateProfile', async () => {
    const oldHash = await bcrypt.hash('OldSecret123!', 10);
    userFindUniqueMock.mockResolvedValue({
      id: 'usr-1',
      email: 'director@mca.dz',
      passwordHash: oldHash,
      fullName: 'Karim Ziani',
      preferredLocale: 'en',
      isActive: true,
    });

    await expect(
      authService.updateProfile('usr-1', {
        currentPassword: 'WrongCurrentPassword',
        newPassword: 'NewStrongPassword9!',
      }),
    ).rejects.toThrow(BadRequestException);
    expect(userUpdateMock).not.toHaveBeenCalled();

    userUpdateMock.mockResolvedValue({
      id: 'usr-1',
      email: 'director@mca.dz',
      fullName: 'Karim Ziani Jr',
      preferredLocale: 'en',
      isActive: true,
    });

    const updated = await authService.updateProfile('usr-1', {
      fullName: 'Karim Ziani Jr',
      currentPassword: 'OldSecret123!',
      newPassword: 'NewStrongPassword9!',
    });

    expect(updated.fullName).toBe('Karim Ziani Jr');
    const updateArgs = userUpdateMock.mock.calls[0][0].data as {
      fullName: string;
      passwordHash: string;
    };
    expect(updateArgs.passwordHash).not.toBe('NewStrongPassword9!');
    expect(
      await bcrypt.compare('NewStrongPassword9!', updateArgs.passwordHash),
    ).toBe(true);
  });
});
