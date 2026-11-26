import { ActivityService } from './activity.service.js';
import { AddWorkspaceMemberDto } from './dto/add-workspace-member.dto.js';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto.js';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';
import { WorkspaceAnalyticsService } from './workspace-analytics.service.js';
import { WorkspacesService } from './workspaces.service.js';
export declare class WorkspacesController {
    private readonly workspacesService;
    private readonly activityService;
    private readonly analyticsService;
    constructor(workspacesService: WorkspacesService, activityService: ActivityService, analyticsService: WorkspaceAnalyticsService);
    updateCurrentWorkspace(workspaceId: string, actorUserId: string, dto: UpdateWorkspaceDto): Promise<{
        id: string;
        updatedAt: Date;
        name: string;
        slug: string;
        country: string | null;
        league: string | null;
        isSynthetic: boolean;
    }>;
    getDepartmentAnalytics(workspaceId: string): Promise<import("./workspace-analytics.service.js").WorkspaceDepartmentAnalyticsResponse>;
    listMembers(workspaceId: string): Promise<{
        members: {
            id: string;
            userId: string;
            fullName: string;
            email: string;
            role: import("@prisma/client").$Enums.WorkspaceRole;
            isActive: boolean;
            joinedAt: Date;
        }[];
        currentMembers: number;
        maxMembers: number | null;
    }>;
    addMember(workspaceId: string, actorUserId: string, dto: AddWorkspaceMemberDto): Promise<{
        id: string;
        userId: string;
        fullName: string;
        email: string;
        role: import("@prisma/client").$Enums.WorkspaceRole;
        isActive: boolean;
        joinedAt: Date;
        createdNewAccount: boolean;
    }>;
    updateMemberRole(workspaceId: string, memberId: string, dto: UpdateMemberRoleDto): Promise<{
        id: string;
        userId: string;
        fullName: string;
        email: string;
        role: import("@prisma/client").$Enums.WorkspaceRole;
        isActive: boolean;
        joinedAt: Date;
    }>;
    removeMember(workspaceId: string, memberId: string): Promise<{
        deleted: boolean;
        memberId: string;
    }>;
    listActivity(workspaceId: string, userId: string): Promise<{
        items: {
            id: string;
            workspaceId: string;
            actionType: string;
            entityTitle: string;
            entityLink: string | null;
            metadata: import("@prisma/client/runtime/client").JsonValue;
            createdAt: Date;
            isRead: boolean;
            actor: {
                id: string;
                email: string;
                fullName: string;
            } | null;
        }[];
        unreadCount: number;
    }>;
    markAllActivityRead(workspaceId: string, userId: string): Promise<{
        markedCount: number;
        unreadCount: number;
    }>;
}
