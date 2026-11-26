var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
let ActivityService = class ActivityService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async record(params) {
        await this.prisma.workspaceActivity.create({
            data: {
                workspaceId: params.workspaceId,
                actorUserId: params.actorUserId ?? null,
                actionType: params.actionType,
                entityTitle: params.entityTitle,
                entityLink: params.entityLink ?? null,
                ...(params.metadata !== undefined ? { metadata: params.metadata } : {}),
            },
        });
    }
    async listRecent(workspaceId, userId, limit = 25) {
        const [rows, unreadCount] = await Promise.all([
            this.prisma.workspaceActivity.findMany({
                where: { workspaceId },
                include: {
                    actor: {
                        select: {
                            id: true,
                            fullName: true,
                            email: true,
                        },
                    },
                },
                orderBy: [{ createdAt: 'desc' }],
                take: limit,
            }),
            this.prisma.workspaceActivity.count({
                where: {
                    workspaceId,
                    NOT: {
                        readByUserIds: { has: userId },
                    },
                },
            }),
        ]);
        return {
            items: rows.map((row) => ({
                id: row.id,
                workspaceId: row.workspaceId,
                actionType: row.actionType,
                entityTitle: row.entityTitle,
                entityLink: row.entityLink,
                metadata: row.metadata,
                createdAt: row.createdAt,
                isRead: row.readByUserIds.includes(userId),
                actor: row.actor,
            })),
            unreadCount,
        };
    }
    async markAllRead(workspaceId, userId) {
        const affected = await this.prisma.$executeRaw `
      UPDATE "WorkspaceActivity"
      SET "readByUserIds" = array_append("readByUserIds", ${userId})
      WHERE "workspaceId" = ${workspaceId}
        AND NOT (${userId} = ANY("readByUserIds"))
    `;
        return {
            markedCount: Number(affected),
            unreadCount: 0,
        };
    }
};
ActivityService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], ActivityService);
export { ActivityService };
//# sourceMappingURL=activity.service.js.map