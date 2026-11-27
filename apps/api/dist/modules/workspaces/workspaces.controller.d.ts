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
    getCurrentUsage(workspaceId: string): Promise<{
        workspaceId: string;
        plan: {
            code: null;
            canonicalTier: "STARTER";
            name: string;
            annualPriceEur: null;
            currency: string;
        };
        subscription: {
            status: "PENDING";
            isTrial: boolean;
            expiresAt: null;
            renewalDate: null;
        };
        limits: import("../../common/constants/plan-limits.js").PlanQuotaLimits;
        usage: {
            membersUsed: number;
            privatePlayersUsed: number;
            shortlistsUsed: number;
            aiQueriesUsedThisMonth: number;
            aiQuotaResetsAt: string;
            canExportPdf: boolean;
        };
    } | {
        workspaceId: string;
        plan: {
            code: import("@prisma/client").$Enums.PlanTier;
            canonicalTier: import("../../common/constants/plan-limits.js").CanonicalPlanTier;
            name: string;
            annualPriceEur: number | null;
            currency: string;
        };
        subscription: {
            status: import("@prisma/client").$Enums.SubscriptionStatus;
            isTrial: boolean;
            expiresAt: Date;
            renewalDate: Date;
        };
        limits: {
            maxMembers: number | null;
            maxPrivatePlayers: number | null;
            maxShortlists: number | null;
            maxComparePlayers: number | null;
            monthlyAiQueries: number | null;
            canExportPdf: boolean;
        };
        usage: {
            membersUsed: number;
            privatePlayersUsed: number;
            shortlistsUsed: number;
            aiQueriesUsedThisMonth: number;
            aiQuotaResetsAt: string;
            canExportPdf: boolean;
        };
    }>;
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
                email: string;
                id: string;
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
