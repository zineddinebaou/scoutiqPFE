import { ActivityService } from './activity.service.js';
import { AddWorkspaceMemberDto } from './dto/add-workspace-member.dto.js';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto.js';
import { WorkspacesService } from './workspaces.service.js';
export declare class WorkspacesController {
    private readonly workspacesService;
    private readonly activityService;
    constructor(workspacesService: WorkspacesService, activityService: ActivityService);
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
