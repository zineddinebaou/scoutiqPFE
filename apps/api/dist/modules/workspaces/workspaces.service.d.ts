import { PrismaService } from '../../prisma/prisma.service.js';
import { SubscriptionEnforcementService } from '../billing/subscription-enforcement.service.js';
import { ActivityService } from './activity.service.js';
import type { AddWorkspaceMemberDto } from './dto/add-workspace-member.dto.js';
import type { UpdateMemberRoleDto } from './dto/update-member-role.dto.js';
import type { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';
export declare class WorkspacesService {
    private readonly prisma;
    private readonly subscriptionEnforcement;
    private readonly activityService?;
    constructor(prisma: PrismaService, subscriptionEnforcement: SubscriptionEnforcementService, activityService?: ActivityService | undefined);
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
    addMember(workspaceId: string, dto: AddWorkspaceMemberDto, actorUserId?: string): Promise<{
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
    updateCurrentWorkspace(workspaceId: string, dto: UpdateWorkspaceDto, actorUserId?: string): Promise<{
        id: string;
        updatedAt: Date;
        name: string;
        slug: string;
        country: string | null;
        league: string | null;
        isSynthetic: boolean;
    }>;
}
