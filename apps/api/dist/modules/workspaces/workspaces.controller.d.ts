import { AddWorkspaceMemberDto } from './dto/add-workspace-member.dto.js';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto.js';
import { WorkspacesService } from './workspaces.service.js';
export declare class WorkspacesController {
    private readonly workspacesService;
    constructor(workspacesService: WorkspacesService);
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
    addMember(workspaceId: string, dto: AddWorkspaceMemberDto): Promise<{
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
}
