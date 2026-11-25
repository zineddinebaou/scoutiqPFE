import { PrismaService } from '../../prisma/prisma.service.js';
import type { AddShortlistPlayerDto } from './dto/add-shortlist-player.dto.js';
import type { CreatePipelineEntryDto } from './dto/create-pipeline-entry.dto.js';
import type { CreateScoutingReportDto } from './dto/create-scouting-report.dto.js';
import type { CreateShortlistDto } from './dto/create-shortlist.dto.js';
import type { QueryReportsDto } from './dto/query-reports.dto.js';
import type { UpdatePipelineStageDto } from './dto/update-pipeline-stage.dto.js';
export declare class ScoutingService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    createShortlist(workspaceId: string, userId: string, dto: CreateShortlistDto): Promise<{
        _count: {
            players: number;
        };
    } & {
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        description: string | null;
        createdById: string;
    }>;
    listShortlists(workspaceId: string): Promise<{
        playerCount: number;
        players: ({
            player: {
                id: string;
                isSynthetic: boolean;
                fullName: string;
                nationality: string;
                currentClub: {
                    id: string;
                    name: string;
                    shortName: string | null;
                } | null;
                seasonStats: {
                    minutesPlayed: number | null;
                    scoutIqRating: number | null;
                    per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                    percentiles: import("@prisma/client/runtime/client").JsonValue;
                    sampleSizeSufficient: boolean;
                }[];
                dateOfBirth: Date | null;
                primaryPosition: string;
                dataSource: string;
            };
        } & {
            id: string;
            workspaceId: string;
            updatedAt: Date;
            playerId: string;
            priority: import("@prisma/client").$Enums.PriorityLevel;
            notes: string | null;
            addedAt: Date;
            shortlistId: string;
        })[];
        createdBy: {
            id: string;
            email: string;
            fullName: string;
        };
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        description: string | null;
        createdById: string;
    }[]>;
    addPlayerToShortlist(workspaceId: string, shortlistId: string, dto: AddShortlistPlayerDto): Promise<{
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                scoutIqRating: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                sampleSizeSufficient: boolean;
            }[];
            dateOfBirth: Date | null;
            primaryPosition: string;
            dataSource: string;
        };
    } & {
        id: string;
        workspaceId: string;
        updatedAt: Date;
        playerId: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        notes: string | null;
        addedAt: Date;
        shortlistId: string;
    }>;
    removePlayerFromShortlist(workspaceId: string, shortlistId: string, playerId: string): Promise<{
        deleted: boolean;
        shortlistId: string;
        playerId: string;
    }>;
    createReport(workspaceId: string, authorId: string, dto: CreateScoutingReportDto): Promise<{
        overallAssessment: string | null;
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                scoutIqRating: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                sampleSizeSufficient: boolean;
            }[];
            dateOfBirth: Date | null;
            primaryPosition: string;
            dataSource: string;
        };
        author: {
            id: string;
            email: string;
            fullName: string;
        };
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        playerId: string;
        assignmentId: string | null;
        matchContext: string | null;
        matchDate: Date | null;
        minutesObserved: number | null;
        technicalRating: number | null;
        tacticalRating: number | null;
        physicalRating: number | null;
        mentalRating: number | null;
        overallRating: number;
        strengths: string | null;
        weaknesses: string | null;
        recommendation: import("@prisma/client").$Enums.RecommendationType;
        summary: string | null;
        isApproved: boolean;
        authorId: string;
    }>;
    listReports(workspaceId: string, query: QueryReportsDto): Promise<{
        overallAssessment: string | null;
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                scoutIqRating: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                sampleSizeSufficient: boolean;
            }[];
            dateOfBirth: Date | null;
            primaryPosition: string;
            dataSource: string;
        };
        author: {
            id: string;
            email: string;
            fullName: string;
        };
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        playerId: string;
        assignmentId: string | null;
        matchContext: string | null;
        matchDate: Date | null;
        minutesObserved: number | null;
        technicalRating: number | null;
        tacticalRating: number | null;
        physicalRating: number | null;
        mentalRating: number | null;
        overallRating: number;
        strengths: string | null;
        weaknesses: string | null;
        recommendation: import("@prisma/client").$Enums.RecommendationType;
        summary: string | null;
        isApproved: boolean;
        authorId: string;
    }[]>;
    createPipelineEntry(workspaceId: string, dto: CreatePipelineEntryDto): Promise<{
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                scoutIqRating: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                sampleSizeSufficient: boolean;
            }[];
            dateOfBirth: Date | null;
            primaryPosition: string;
            dataSource: string;
        };
        assignedScout: {
            id: string;
            email: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        playerId: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        notes: string | null;
        stage: import("@prisma/client").$Enums.PipelineStage;
        assignedScoutId: string | null;
        stageUpdatedAt: Date;
    }>;
    listPipeline(workspaceId: string): Promise<({
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                scoutIqRating: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                sampleSizeSufficient: boolean;
            }[];
            dateOfBirth: Date | null;
            primaryPosition: string;
            dataSource: string;
        };
        assignedScout: {
            id: string;
            email: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        playerId: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        notes: string | null;
        stage: import("@prisma/client").$Enums.PipelineStage;
        assignedScoutId: string | null;
        stageUpdatedAt: Date;
    })[]>;
    updatePipelineStage(workspaceId: string, entryId: string, dto: UpdatePipelineStageDto): Promise<({
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                scoutIqRating: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                sampleSizeSufficient: boolean;
            }[];
            dateOfBirth: Date | null;
            primaryPosition: string;
            dataSource: string;
        };
        assignedScout: {
            id: string;
            email: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        playerId: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        notes: string | null;
        stage: import("@prisma/client").$Enums.PipelineStage;
        assignedScoutId: string | null;
        stageUpdatedAt: Date;
    }) | null>;
    getDashboardSummary(workspaceId: string): Promise<{
        workspaceId: string;
        metrics: {
            totalGlobalPlayersTracked: number;
            shortlistedCount: number;
            shortlistListsCount: number;
            reportsCount: number;
            pendingReviewReportsCount: number;
            activeAssignmentsCount: number;
            activePipelineCount: number;
        };
        pipelineBreakdown: {
            stage: "IDENTIFIED" | "INITIAL_REVIEW" | "SCOUTING" | "SHORTLISTED" | "CONTACT" | "NEGOTIATION" | "SIGNED" | "REJECTED";
            count: number;
        }[];
        topPriorityPlayers: {
            shortlistId: string;
            shortlistName: string;
            priority: import("@prisma/client").$Enums.PriorityLevel;
            notes: string | null;
            player: {
                id: string;
                isSynthetic: boolean;
                fullName: string;
                nationality: string;
                currentClub: {
                    id: string;
                    name: string;
                    shortName: string | null;
                } | null;
                seasonStats: {
                    minutesPlayed: number | null;
                    scoutIqRating: number | null;
                    per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                    percentiles: import("@prisma/client/runtime/client").JsonValue;
                    sampleSizeSufficient: boolean;
                }[];
                dateOfBirth: Date | null;
                primaryPosition: string;
                dataSource: string;
            };
        }[];
        recentReports: {
            overallAssessment: string | null;
            player: {
                id: string;
                isSynthetic: boolean;
                fullName: string;
                nationality: string;
                currentClub: {
                    id: string;
                    name: string;
                    shortName: string | null;
                } | null;
                seasonStats: {
                    minutesPlayed: number | null;
                    scoutIqRating: number | null;
                    per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                    percentiles: import("@prisma/client/runtime/client").JsonValue;
                    sampleSizeSufficient: boolean;
                }[];
                dateOfBirth: Date | null;
                primaryPosition: string;
                dataSource: string;
            };
            author: {
                id: string;
                fullName: string;
            };
            id: string;
            workspaceId: string;
            createdAt: Date;
            updatedAt: Date;
            playerId: string;
            assignmentId: string | null;
            matchContext: string | null;
            matchDate: Date | null;
            minutesObserved: number | null;
            technicalRating: number | null;
            tacticalRating: number | null;
            physicalRating: number | null;
            mentalRating: number | null;
            overallRating: number;
            strengths: string | null;
            weaknesses: string | null;
            recommendation: import("@prisma/client").$Enums.RecommendationType;
            summary: string | null;
            isApproved: boolean;
            authorId: string;
        }[];
    }>;
}
