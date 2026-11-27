import { AdminService } from './admin.service.js';
import { CreateAdminPlayerDto } from './dto/create-admin-player.dto.js';
import { QueryAdminPlayersDto } from './dto/query-admin-players.dto.js';
import { QueryAdminWorkspacesDto } from './dto/query-admin-workspaces.dto.js';
import { UpdateAdminPlayerDto } from './dto/update-admin-player.dto.js';
import { UpdateWorkspaceSubscriptionDto } from './dto/update-workspace-subscription.dto.js';
export declare class AdminController {
    private readonly adminService;
    constructor(adminService: AdminService);
    getOverview(): Promise<{
        totalWorkspaces: number;
        activeSubscriptions: number;
        inactiveSubscriptions: number;
        trialOrPendingWorkspaces: number;
        arr: number;
        annualRecurringRevenue: number;
        currency: string;
        totalPlayers: number;
        totalGlobalPlayers: number;
        totalPrivatePlayers: number;
        totalUsers: number;
        planBreakdown: {
            code: import("@prisma/client").$Enums.PlanTier;
            name: string;
            annualPriceEur: number | null;
            activeCount: number;
            revenueEur: number;
        }[];
    }>;
    listWorkspaces(query: QueryAdminWorkspacesDto): Promise<{
        id: string;
        name: string;
        slug: string;
        country: string | null;
        league: string | null;
        isSynthetic: boolean;
        createdAt: Date;
        memberCount: number;
        owner: {
            id: string;
            fullName: string;
            email: string;
            role: import("@prisma/client").$Enums.WorkspaceRole;
        } | null;
        subscription: {
            id: string;
            status: import("@prisma/client").$Enums.SubscriptionStatus;
            planCode: import("@prisma/client").$Enums.PlanTier;
            planName: string;
            annualPriceEur: number | null;
            currency: string;
            startDate: Date;
            renewalDate: Date;
            expiresAt: Date;
            paymentStatus: string;
        } | null;
    }[]>;
    updateWorkspaceSubscription(workspaceId: string, actorUserId: string, dto: UpdateWorkspaceSubscriptionDto): Promise<{
        workspaceId: string;
        subscription: {
            id: string;
            status: import("@prisma/client").$Enums.SubscriptionStatus;
            planCode: import("@prisma/client").$Enums.PlanTier;
            planName: string;
            annualPriceEur: number | null;
            currency: string;
            startDate: Date;
            renewalDate: Date;
            expiresAt: Date;
            paymentStatus: string;
        };
    }>;
    listPlayers(query: QueryAdminPlayersDto): Promise<{
        data: {
            id: string;
            workspaceId: string | null;
            workspaceName: string | null;
            scope: string;
            fullName: string;
            age: number | null;
            nationality: string;
            primaryPosition: string;
            secondaryPositions: string[];
            heightCm: number | null;
            preferredFoot: import("@prisma/client").$Enums.PreferredFoot | null;
            marketValueEur: number | null;
            dataSource: string;
            isSynthetic: boolean;
            clubId: string | null;
            clubName: string | null;
            leagueName: string;
            latestStat: {
                id: string;
                seasonLabel: string;
                minutesPlayed: number | null;
                goals: number | null;
                assists: number | null;
                expectedGoals: number | null;
                expectedAssists: number | null;
                progressivePasses: number | null;
                tacklesWon: number | null;
                interceptions: number | null;
                scoutIqRating: number | null;
                per90Metrics: Record<string, number> | null;
            } | null;
            updatedAt: Date;
        }[];
        meta: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    createPlayer(dto: CreateAdminPlayerDto): Promise<{
        id: string;
        workspaceId: string | null;
        workspaceName: string | null;
        scope: string;
        fullName: string;
        age: number | null;
        nationality: string;
        primaryPosition: string;
        secondaryPositions: string[];
        heightCm: number | null;
        preferredFoot: import("@prisma/client").$Enums.PreferredFoot | null;
        marketValueEur: number | null;
        dataSource: string;
        isSynthetic: boolean;
        clubId: string | null;
        clubName: string | null;
        leagueName: string;
        latestStat: {
            id: string;
            seasonLabel: string;
            minutesPlayed: number | null;
            goals: number | null;
            assists: number | null;
            expectedGoals: number | null;
            expectedAssists: number | null;
            progressivePasses: number | null;
            tacklesWon: number | null;
            interceptions: number | null;
            scoutIqRating: number | null;
            per90Metrics: Record<string, number> | null;
        } | null;
        updatedAt: Date;
    }>;
    updatePlayer(playerId: string, dto: UpdateAdminPlayerDto): Promise<{
        id: string;
        workspaceId: string | null;
        workspaceName: string | null;
        scope: string;
        fullName: string;
        age: number | null;
        nationality: string;
        primaryPosition: string;
        secondaryPositions: string[];
        heightCm: number | null;
        preferredFoot: import("@prisma/client").$Enums.PreferredFoot | null;
        marketValueEur: number | null;
        dataSource: string;
        isSynthetic: boolean;
        clubId: string | null;
        clubName: string | null;
        leagueName: string;
        latestStat: {
            id: string;
            seasonLabel: string;
            minutesPlayed: number | null;
            goals: number | null;
            assists: number | null;
            expectedGoals: number | null;
            expectedAssists: number | null;
            progressivePasses: number | null;
            tacklesWon: number | null;
            interceptions: number | null;
            scoutIqRating: number | null;
            per90Metrics: Record<string, number> | null;
        } | null;
        updatedAt: Date;
    }>;
    deletePlayer(playerId: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}
