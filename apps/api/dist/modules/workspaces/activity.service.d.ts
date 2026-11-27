import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
export type WorkspaceActivityAction = 'ASSIGNMENT_CREATED' | 'ASSIGNMENT_COMPLETED' | 'REPORT_CREATED' | 'MATCH_LOG_CREATED' | 'SCORECARD_CREATED' | 'LINEUP_SAVED' | 'PIPELINE_MOVED' | 'MEMBER_ADDED' | 'SUBSCRIPTION_UPDATED' | 'WORKSPACE_UPDATED' | 'DATA_EXPORTED';
export interface RecordActivityParams {
    workspaceId: string;
    actorUserId?: string | null;
    actionType: WorkspaceActivityAction;
    entityTitle: string;
    entityLink?: string | null;
    metadata?: Prisma.InputJsonValue;
}
export declare class ActivityService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    record(params: RecordActivityParams): Promise<void>;
    listRecent(workspaceId: string, userId: string, limit?: number): Promise<{
        items: {
            id: string;
            workspaceId: string;
            actionType: string;
            entityTitle: string;
            entityLink: string | null;
            metadata: Prisma.JsonValue;
            createdAt: Date;
            isRead: boolean;
            actor: {
                email: string;
                id: string;
                fullName: string;
            } | null;
        }[];
        unreadCount: number;
    }>;
    markAllRead(workspaceId: string, userId: string): Promise<{
        markedCount: number;
        unreadCount: number;
    }>;
}
