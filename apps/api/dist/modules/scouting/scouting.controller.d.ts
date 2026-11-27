import type { Response } from 'express';
import type { WorkspaceMemberContext } from '../../common/types/auth.types.js';
import { AddShortlistPlayerDto } from './dto/add-shortlist-player.dto.js';
import { CreateAssignmentDto } from './dto/create-assignment.dto.js';
import { CreateMatchLogDto } from './dto/create-match-log.dto.js';
import { CreateMatchScorecardDto } from './dto/create-match-scorecard.dto.js';
import { CreatePipelineEntryDto } from './dto/create-pipeline-entry.dto.js';
import { CreateScoutingReportDto } from './dto/create-scouting-report.dto.js';
import { CreateShortlistDto } from './dto/create-shortlist.dto.js';
import { QueryAssignmentsDto } from './dto/query-assignments.dto.js';
import { QueryMatchLogsDto } from './dto/query-match-logs.dto.js';
import { QueryMatchScorecardsDto } from './dto/query-match-scorecards.dto.js';
import { QueryReportsDto } from './dto/query-reports.dto.js';
import { SaveTacticalLineupDto } from './dto/save-tactical-lineup.dto.js';
import { UpdateAssignmentStatusDto } from './dto/update-assignment-status.dto.js';
import { UpdatePipelineStageDto } from './dto/update-pipeline-stage.dto.js';
import { ScoutingService } from './scouting.service.js';
export declare class ScoutingController {
    private readonly scoutingService;
    constructor(scoutingService: ScoutingService);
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
        description: string | null;
        priority: import("@prisma/client").$Enums.PriorityLevel;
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
                primaryPosition: string;
                dataSource: string;
                dateOfBirth: Date | null;
                marketValueEur: number | null;
                currentClub: {
                    id: string;
                    name: string;
                    shortName: string | null;
                } | null;
                seasonStats: {
                    minutesPlayed: number | null;
                    per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                    percentiles: import("@prisma/client/runtime/client").JsonValue;
                    scoutIqRating: number | null;
                    sampleSizeSufficient: boolean;
                }[];
            };
        } & {
            id: string;
            workspaceId: string;
            updatedAt: Date;
            playerId: string;
            priority: import("@prisma/client").$Enums.PriorityLevel;
            notes: string | null;
            shortlistId: string;
            addedAt: Date;
        })[];
        createdBy: {
            email: string;
            id: string;
            fullName: string;
        };
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        createdById: string;
    }[]>;
    addPlayerToShortlist(workspaceId: string, shortlistId: string, dto: AddShortlistPlayerDto): Promise<{
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            primaryPosition: string;
            dataSource: string;
            dateOfBirth: Date | null;
            marketValueEur: number | null;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                scoutIqRating: number | null;
                sampleSizeSufficient: boolean;
            }[];
        };
    } & {
        id: string;
        workspaceId: string;
        updatedAt: Date;
        playerId: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        notes: string | null;
        shortlistId: string;
        addedAt: Date;
    }>;
    removePlayerFromShortlist(workspaceId: string, shortlistId: string, playerId: string): Promise<{
        deleted: boolean;
        shortlistId: string;
        playerId: string;
    }>;
    exportShortlistCsv(workspaceId: string, userId: string, shortlistId: string, res: Response): Promise<void>;
    createReport(workspaceId: string, userId: string, dto: CreateScoutingReportDto): Promise<{
        overallAssessment: string | null;
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            primaryPosition: string;
            dataSource: string;
            dateOfBirth: Date | null;
            marketValueEur: number | null;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                scoutIqRating: number | null;
                sampleSizeSufficient: boolean;
            }[];
        };
        author: {
            email: string;
            id: string;
            fullName: string;
        };
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        playerId: string;
        authorId: string;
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
        summary: string | null;
        recommendation: import("@prisma/client").$Enums.RecommendationType;
        isApproved: boolean;
    }>;
    listReports(workspaceId: string, query: QueryReportsDto): Promise<{
        overallAssessment: string | null;
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            primaryPosition: string;
            dataSource: string;
            dateOfBirth: Date | null;
            marketValueEur: number | null;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                scoutIqRating: number | null;
                sampleSizeSufficient: boolean;
            }[];
        };
        author: {
            email: string;
            id: string;
            fullName: string;
        };
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        playerId: string;
        authorId: string;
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
        summary: string | null;
        recommendation: import("@prisma/client").$Enums.RecommendationType;
        isApproved: boolean;
    }[]>;
    createPipelineEntry(workspaceId: string, dto: CreatePipelineEntryDto): Promise<{
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            primaryPosition: string;
            dataSource: string;
            dateOfBirth: Date | null;
            marketValueEur: number | null;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                scoutIqRating: number | null;
                sampleSizeSufficient: boolean;
            }[];
        };
        assignedScout: {
            email: string;
            id: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        playerId: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        stage: import("@prisma/client").$Enums.PipelineStage;
        assignedScoutId: string | null;
        notes: string | null;
        stageUpdatedAt: Date;
    }>;
    listPipeline(workspaceId: string): Promise<({
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            primaryPosition: string;
            dataSource: string;
            dateOfBirth: Date | null;
            marketValueEur: number | null;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                scoutIqRating: number | null;
                sampleSizeSufficient: boolean;
            }[];
        };
        assignedScout: {
            email: string;
            id: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        playerId: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        stage: import("@prisma/client").$Enums.PipelineStage;
        assignedScoutId: string | null;
        notes: string | null;
        stageUpdatedAt: Date;
    })[]>;
    updatePipelineStage(workspaceId: string, userId: string, entryId: string, dto: UpdatePipelineStageDto): Promise<({
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            primaryPosition: string;
            dataSource: string;
            dateOfBirth: Date | null;
            marketValueEur: number | null;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                scoutIqRating: number | null;
                sampleSizeSufficient: boolean;
            }[];
        };
        assignedScout: {
            email: string;
            id: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        playerId: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        stage: import("@prisma/client").$Enums.PipelineStage;
        assignedScoutId: string | null;
        notes: string | null;
        stageUpdatedAt: Date;
    }) | null>;
    listAssignments(workspaceId: string, query: QueryAssignmentsDto): Promise<({
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            primaryPosition: string;
            dataSource: string;
            dateOfBirth: Date | null;
            marketValueEur: number | null;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                scoutIqRating: number | null;
                sampleSizeSufficient: boolean;
            }[];
        };
        assignedBy: {
            email: string;
            id: string;
            fullName: string;
        };
        assignedTo: {
            email: string;
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.AssignmentStatus;
        playerId: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        notes: string | null;
        assignedToUserId: string;
        title: string;
        dueDate: Date | null;
        assignedByUserId: string;
    })[]>;
    createAssignment(workspaceId: string, userId: string, dto: CreateAssignmentDto): Promise<{
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            primaryPosition: string;
            dataSource: string;
            dateOfBirth: Date | null;
            marketValueEur: number | null;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                scoutIqRating: number | null;
                sampleSizeSufficient: boolean;
            }[];
        };
        assignedBy: {
            email: string;
            id: string;
            fullName: string;
        };
        assignedTo: {
            email: string;
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.AssignmentStatus;
        playerId: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        notes: string | null;
        assignedToUserId: string;
        title: string;
        dueDate: Date | null;
        assignedByUserId: string;
    }>;
    updateAssignmentStatus(workspaceMember: WorkspaceMemberContext, assignmentId: string, dto: UpdateAssignmentStatusDto): Promise<({
        player: {
            id: string;
            isSynthetic: boolean;
            fullName: string;
            nationality: string;
            primaryPosition: string;
            dataSource: string;
            dateOfBirth: Date | null;
            marketValueEur: number | null;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
            seasonStats: {
                minutesPlayed: number | null;
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
                scoutIqRating: number | null;
                sampleSizeSufficient: boolean;
            }[];
        };
        assignedBy: {
            email: string;
            id: string;
            fullName: string;
        };
        assignedTo: {
            email: string;
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        workspaceId: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.AssignmentStatus;
        playerId: string;
        priority: import("@prisma/client").$Enums.PriorityLevel;
        notes: string | null;
        assignedToUserId: string;
        title: string;
        dueDate: Date | null;
        assignedByUserId: string;
    }) | null>;
    listMatchLogs(workspaceId: string, query: QueryMatchLogsDto): Promise<{
        id: string;
        workspaceId: string;
        playerId: string;
        scoutUserId: string;
        opponent: string;
        competition: string;
        matchDate: Date;
        venue: string;
        scoutingMode: string;
        minutesPlayed: number;
        startedMatch: boolean;
        matchRating: number;
        tacticalNotes: string;
        createdAt: Date;
        updatedAt: Date;
        player: {
            id: string;
            fullName: string;
            primaryPosition: string;
            clubName: string | null;
            isSynthetic: boolean;
        };
        scout: {
            id: string;
            fullName: string;
        };
    }[]>;
    createMatchLog(workspaceId: string, userId: string, dto: CreateMatchLogDto): Promise<{
        id: string;
        workspaceId: string;
        playerId: string;
        scoutUserId: string;
        opponent: string;
        competition: string;
        matchDate: Date;
        venue: string;
        scoutingMode: string;
        minutesPlayed: number;
        startedMatch: boolean;
        matchRating: number;
        tacticalNotes: string;
        createdAt: Date;
        updatedAt: Date;
        player: {
            id: string;
            fullName: string;
            primaryPosition: string;
            clubName: string | null;
            isSynthetic: boolean;
        };
        scout: {
            id: string;
            fullName: string;
        };
    }>;
    deleteMatchLog(workspaceMember: WorkspaceMemberContext, matchLogId: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
    listMatchScorecards(workspaceId: string, query: QueryMatchScorecardsDto): Promise<{
        id: string;
        workspaceId: string;
        playerId: string;
        authorId: string;
        matchTitle: string;
        opponent: string;
        matchDate: Date;
        minutesObserved: number;
        technicalRating: number;
        tacticalRating: number;
        physicalRating: number;
        mentalRating: number;
        overallRating: number;
        strengths: string;
        weaknesses: string;
        verdict: string;
        createdAt: Date;
        player: {
            id: string;
            fullName: string;
            primaryPosition: string;
            clubName: string | null;
            isSynthetic: boolean;
        };
        author: {
            id: string;
            fullName: string;
        };
    }[]>;
    createMatchScorecard(workspaceId: string, userId: string, dto: CreateMatchScorecardDto): Promise<{
        id: string;
        workspaceId: string;
        playerId: string;
        authorId: string;
        matchTitle: string;
        opponent: string;
        matchDate: Date;
        minutesObserved: number;
        technicalRating: number;
        tacticalRating: number;
        physicalRating: number;
        mentalRating: number;
        overallRating: number;
        strengths: string;
        weaknesses: string;
        verdict: string;
        createdAt: Date;
        player: {
            id: string;
            fullName: string;
            primaryPosition: string;
            clubName: string | null;
            isSynthetic: boolean;
        };
        author: {
            id: string;
            fullName: string;
        };
    }>;
    listTacticalLineups(workspaceId: string): Promise<{
        id: string;
        workspaceId: string;
        name: string;
        formation: string;
        slots: Record<string, {
            primaryPlayerId: string | null;
            backupPlayerId: string | null;
            primaryPlayer: {
                id: string;
                fullName: string;
                primaryPosition: string;
                clubName: string | null;
                marketValueEur: number | null;
                scoutIqRating: number | null;
                contractExpiresAt: Date | null;
                isSynthetic: boolean;
            } | null | undefined;
            backupPlayer: {
                id: string;
                fullName: string;
                primaryPosition: string;
                clubName: string | null;
                marketValueEur: number | null;
                scoutIqRating: number | null;
                contractExpiresAt: Date | null;
                isSynthetic: boolean;
            } | null | undefined;
        }>;
        createdBy: {
            id: string;
            fullName: string;
        };
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    saveTacticalLineup(workspaceId: string, userId: string, dto: SaveTacticalLineupDto): Promise<{
        id: string;
        workspaceId: string;
        name: string;
        formation: string;
        slots: Record<string, {
            primaryPlayerId: string | null;
            backupPlayerId: string | null;
            primaryPlayer: {
                id: string;
                fullName: string;
                primaryPosition: string;
                clubName: string | null;
                marketValueEur: number | null;
                scoutIqRating: number | null;
                contractExpiresAt: Date | null;
                isSynthetic: boolean;
            } | null | undefined;
            backupPlayer: {
                id: string;
                fullName: string;
                primaryPosition: string;
                clubName: string | null;
                marketValueEur: number | null;
                scoutIqRating: number | null;
                contractExpiresAt: Date | null;
                isSynthetic: boolean;
            } | null | undefined;
        }>;
        createdBy: {
            id: string;
            fullName: string;
        };
        createdAt: Date;
        updatedAt: Date;
    }>;
    getDashboard(workspaceId: string): Promise<{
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
                primaryPosition: string;
                dataSource: string;
                dateOfBirth: Date | null;
                marketValueEur: number | null;
                currentClub: {
                    id: string;
                    name: string;
                    shortName: string | null;
                } | null;
                seasonStats: {
                    minutesPlayed: number | null;
                    per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                    percentiles: import("@prisma/client/runtime/client").JsonValue;
                    scoutIqRating: number | null;
                    sampleSizeSufficient: boolean;
                }[];
            };
        }[];
        recentReports: {
            overallAssessment: string | null;
            player: {
                id: string;
                isSynthetic: boolean;
                fullName: string;
                nationality: string;
                primaryPosition: string;
                dataSource: string;
                dateOfBirth: Date | null;
                marketValueEur: number | null;
                currentClub: {
                    id: string;
                    name: string;
                    shortName: string | null;
                } | null;
                seasonStats: {
                    minutesPlayed: number | null;
                    per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                    percentiles: import("@prisma/client/runtime/client").JsonValue;
                    scoutIqRating: number | null;
                    sampleSizeSufficient: boolean;
                }[];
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
            authorId: string;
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
            summary: string | null;
            recommendation: import("@prisma/client").$Enums.RecommendationType;
            isApproved: boolean;
        }[];
    }>;
}
