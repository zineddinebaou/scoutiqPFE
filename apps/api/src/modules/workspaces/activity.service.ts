import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';

export type WorkspaceActivityAction =
  | 'ASSIGNMENT_CREATED'
  | 'ASSIGNMENT_COMPLETED'
  | 'REPORT_CREATED'
  | 'MATCH_LOG_CREATED'
  | 'SCORECARD_CREATED'
  | 'LINEUP_SAVED'
  | 'PIPELINE_MOVED'
  | 'MEMBER_ADDED'
  | 'SUBSCRIPTION_UPDATED'
  | 'WORKSPACE_UPDATED'
  | 'DATA_EXPORTED';

export interface RecordActivityParams {
  workspaceId: string;
  actorUserId?: string | null;
  actionType: WorkspaceActivityAction;
  entityTitle: string;
  entityLink?: string | null;
  metadata?: Prisma.InputJsonValue;
}

@Injectable()
export class ActivityService {
  constructor(private readonly prisma: PrismaService) {}

  async record(params: RecordActivityParams): Promise<void> {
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

  async listRecent(workspaceId: string, userId: string, limit = 25) {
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

  async markAllRead(workspaceId: string, userId: string) {
    const affected = await this.prisma.$executeRaw`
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
}
