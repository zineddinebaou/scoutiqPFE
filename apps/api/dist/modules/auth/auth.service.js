var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { randomBytes } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, UnauthorizedException, } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PlanTier, SubscriptionStatus, WorkspaceRole } from '@prisma/client';
import bcrypt from 'bcrypt';
import { isSuperAdminEmail } from '../../common/config/super-admin.config.js';
import { PrismaService } from '../../prisma/prisma.service.js';
const BCRYPT_SALT_ROUNDS = 12;
function toWorkspaceSlug(clubName) {
    const base = clubName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48);
    const suffix = randomBytes(3).toString('hex');
    return `${base || 'club'}-${suffix}`;
}
let AuthService = class AuthService {
    prisma;
    jwtService;
    constructor(prisma, jwtService) {
        this.prisma = prisma;
        this.jwtService = jwtService;
    }
    async register(dto) {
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
        const authenticatedUser = {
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
    async login(dto) {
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
        const passwordMatches = await bcrypt.compare(dto.password, record.passwordHash);
        if (!passwordMatches) {
            throw new UnauthorizedException('Invalid email or password.');
        }
        const user = {
            id: record.id,
            email: record.email,
            fullName: record.fullName,
            preferredLocale: record.preferredLocale,
            isActive: record.isActive,
            isSuperAdmin: isSuperAdminEmail(record.email),
        };
        const workspaces = record.memberships.map((m) => ({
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
    async getMe(userId) {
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
        const user = {
            ...rawUser,
            isSuperAdmin: isSuperAdminEmail(rawUser.email),
        };
        const workspaces = memberships.map((m) => ({
            ...m.workspace,
            role: m.role,
        }));
        return {
            user,
            workspaces,
        };
    }
    async updateProfile(userId, dto) {
        const wantsNameUpdate = dto.fullName !== undefined;
        const wantsPasswordUpdate = dto.newPassword !== undefined || dto.currentPassword !== undefined;
        if (!wantsNameUpdate && !wantsPasswordUpdate) {
            throw new BadRequestException('Provide fullName or password change fields to update your profile.');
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
        const updateData = {};
        if (wantsNameUpdate) {
            const trimmedName = dto.fullName?.trim() ?? '';
            if (trimmedName.length < 2) {
                throw new BadRequestException('Full name must be at least 2 characters.');
            }
            updateData.fullName = trimmedName;
        }
        if (wantsPasswordUpdate) {
            if (!dto.currentPassword || !dto.newPassword) {
                throw new BadRequestException('Both currentPassword and newPassword are required to change your password.');
            }
            const passwordMatches = await bcrypt.compare(dto.currentPassword, record.passwordHash);
            if (!passwordMatches) {
                throw new BadRequestException('Current password is incorrect.');
            }
            updateData.passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_SALT_ROUNDS);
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
    signToken(user) {
        const payload = {
            sub: user.id,
            email: user.email,
            isSuperAdmin: user.isSuperAdmin ?? isSuperAdminEmail(user.email),
        };
        return this.jwtService.signAsync(payload);
    }
};
AuthService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        JwtService])
], AuthService);
export { AuthService };
//# sourceMappingURL=auth.service.js.map