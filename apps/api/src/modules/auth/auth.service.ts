import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PlanTier, SubscriptionStatus, WorkspaceRole } from '@prisma/client';
import bcrypt from 'bcrypt';
import { isSuperAdminEmail } from '../../common/config/super-admin.config.js';
import type {
  AuthenticatedUser,
  JwtPayload,
  WorkspaceSummary,
} from '../../common/types/auth.types.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';

export interface AuthResponse {
  accessToken: string;
  user: AuthenticatedUser;
  workspaces: WorkspaceSummary[];
}

export interface MeResponse {
  user: AuthenticatedUser;
  workspaces: WorkspaceSummary[];
}

const BCRYPT_SALT_ROUNDS = 12;

function toWorkspaceSlug(clubName: string): string {
  const base = clubName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = randomBytes(3).toString('hex');
  return `${base || 'club'}-${suffix}`;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const email = dto.email.trim().toLowerCase();

    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
    const slug = toWorkspaceSlug(dto.clubName);

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          fullName: dto.fullName.trim(),
          preferredLocale: dto.preferredLocale ?? 'en',
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          preferredLocale: true,
          isActive: true,
        },
      });

      const workspace = await tx.workspace.create({
        data: {
          name: dto.clubName.trim(),
          slug,
        },
        select: {
          id: true,
          name: true,
          slug: true,
          country: true,
          league: true,
          isSynthetic: true,
        },
      });

      const membership = await tx.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId: user.id,
          role: WorkspaceRole.CLUB_ADMIN,
        },
        select: {
          role: true,
        },
      });

      const targetPlanCode = dto.planCode ?? PlanTier.CLUB_STARTER;
      const plan = await tx.subscriptionPlan.findUnique({
        where: { code: targetPlanCode },
        select: { id: true },
      });

      if (plan) {
        const now = new Date();
        const oneYearLater = new Date(now);
        oneYearLater.setUTCFullYear(oneYearLater.getUTCFullYear() + 1);

        await tx.subscription.create({
          data: {
            workspaceId: workspace.id,
            planId: plan.id,
            status: SubscriptionStatus.ACTIVE,
            startDate: now,
            renewalDate: oneYearLater,
            expiresAt: oneYearLater,
            paymentStatus: 'PAID',
            externalRef: `REG-${workspace.id}`,
          },
        });
      }

      return {
        user,
        workspaces: [
          {
            ...workspace,
            role: membership.role,
          },
        ],
      };
    });

    const authenticatedUser: AuthenticatedUser = {
      ...created.user,
      isSuperAdmin: isSuperAdminEmail(created.user.email),
    };
    const accessToken = await this.signToken(authenticatedUser);

    return {
      accessToken,
      user: authenticatedUser,
      workspaces: created.workspaces,
    };
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const email = dto.email.trim().toLowerCase();

    const record = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        fullName: true,
        preferredLocale: true,
        isActive: true,
        memberships: {
          select: {
            role: true,
            workspace: {
              select: {
                id: true,
                name: true,
                slug: true,
                country: true,
                league: true,
                isSynthetic: true,
              },
            },
          },
        },
      },
    });

    if (!record || !record.isActive) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      record.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const user: AuthenticatedUser = {
      id: record.id,
      email: record.email,
      fullName: record.fullName,
      preferredLocale: record.preferredLocale,
      isActive: record.isActive,
      isSuperAdmin: isSuperAdminEmail(record.email),
    };

    const workspaces: WorkspaceSummary[] = record.memberships.map((m) => ({
      ...m.workspace,
      role: m.role,
    }));

    const accessToken = await this.signToken(user);

    return {
      accessToken,
      user,
      workspaces,
    };
  }

  async getMe(userId: string): Promise<MeResponse> {
    const record = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        preferredLocale: true,
        isActive: true,
        memberships: {
          select: {
            role: true,
            workspace: {
              select: {
                id: true,
                name: true,
                slug: true,
                country: true,
                league: true,
                isSynthetic: true,
              },
            },
          },
        },
      },
    });

    if (!record || !record.isActive) {
      throw new UnauthorizedException('Account not found or inactive.');
    }

    const { memberships, ...rawUser } = record;
    const user: AuthenticatedUser = {
      ...rawUser,
      isSuperAdmin: isSuperAdminEmail(rawUser.email),
    };
    const workspaces: WorkspaceSummary[] = memberships.map((m) => ({
      ...m.workspace,
      role: m.role,
    }));

    return {
      user,
      workspaces,
    };
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<AuthenticatedUser> {
    const wantsNameUpdate = dto.fullName !== undefined;
    const wantsPasswordUpdate =
      dto.newPassword !== undefined || dto.currentPassword !== undefined;

    if (!wantsNameUpdate && !wantsPasswordUpdate) {
      throw new BadRequestException(
        'Provide fullName or password change fields to update your profile.',
      );
    }

    const record = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        fullName: true,
        preferredLocale: true,
        isActive: true,
      },
    });

    if (!record || !record.isActive) {
      throw new UnauthorizedException('Account not found or inactive.');
    }

    const updateData: {
      fullName?: string;
      passwordHash?: string;
    } = {};

    if (wantsNameUpdate) {
      const trimmedName = dto.fullName?.trim() ?? '';
      if (trimmedName.length < 2) {
        throw new BadRequestException(
          'Full name must be at least 2 characters.',
        );
      }
      updateData.fullName = trimmedName;
    }

    if (wantsPasswordUpdate) {
      if (!dto.currentPassword || !dto.newPassword) {
        throw new BadRequestException(
          'Both currentPassword and newPassword are required to change your password.',
        );
      }
      const passwordMatches = await bcrypt.compare(
        dto.currentPassword,
        record.passwordHash,
      );
      if (!passwordMatches) {
        throw new BadRequestException('Current password is incorrect.');
      }
      updateData.passwordHash = await bcrypt.hash(
        dto.newPassword,
        BCRYPT_SALT_ROUNDS,
      );
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        fullName: true,
        preferredLocale: true,
        isActive: true,
      },
    });

    return {
      ...updatedUser,
      isSuperAdmin: isSuperAdminEmail(updatedUser.email),
    };
  }

  private signToken(user: AuthenticatedUser): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      isSuperAdmin: user.isSuperAdmin ?? isSuperAdminEmail(user.email),
    };
    return this.jwtService.signAsync(payload);
  }
}
