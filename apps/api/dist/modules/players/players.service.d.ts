import type { Prisma } from '@prisma/client';
import type { WorkspaceMemberContext } from '../../common/types/auth.types.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SubscriptionEnforcementService } from '../billing/subscription-enforcement.service.js';
import type { CreateClubPlayerDto } from './dto/create-player.dto.js';
import type { ContractStatusFilter, PlayerScopeFilter, QueryPlayersDto } from './dto/query-players.dto.js';
export interface DiscoveryHighlightMetric {
    key: 'scoutIqRating' | 'progressivePassesPer90' | 'xgPlusXaPer90' | 'tacklesPlusInterceptionsPer90';
    value: number;
    per90: number | null;
}
export type PlayerScopeLabel = 'GLOBAL_CATALOG' | 'CLUB_PRIVATE';
export interface DiscoveryPlayerItem {
    id: string;
    workspaceId: string | null;
    scope: PlayerScopeLabel;
    fullName: string;
    age: number | null;
    nationality: string;
    primaryPosition: string;
    clubName: string | null;
    minutesPlayed: number;
    marketValueEur: number | null;
    contractExpiresAt: Date | null;
    scoutIqRating: number | null;
    isSynthetic: boolean;
    highlightMetric: DiscoveryHighlightMetric;
}
export interface SimilarPlayerMatch {
    id: string;
    workspaceId: string | null;
    scope: PlayerScopeLabel;
    fullName: string;
    age: number | null;
    nationality: string;
    primaryPosition: string;
    clubName: string | null;
    marketValueEur: number | null;
    contractExpiresAt: Date | null;
    scoutIqRating: number | null;
    minutesPlayed: number | null;
    isSynthetic: boolean;
    similarityScore: number;
    marketValueDiffEur: number | null;
    ageDiff: number | null;
    isYounger: boolean;
    isLowerValue: boolean;
    isMoneyballBargain: boolean;
}
export interface SimilarPlayersResponse {
    target: {
        id: string;
        fullName: string;
        primaryPosition: string;
        age: number | null;
        marketValueEur: number | null;
        contractExpiresAt: Date | null;
        scoutIqRating: number | null;
    };
    similarPlayers: SimilarPlayerMatch[];
}
export interface DiscoveryCohortsResponse {
    minMinutesThreshold: number;
    u21Talents: DiscoveryPlayerItem[];
    progressivePassers: DiscoveryPlayerItem[];
    clinicalAttackers: DiscoveryPlayerItem[];
    ballWinners: DiscoveryPlayerItem[];
}
export declare class PlayersService {
    private readonly prisma;
    private readonly subscriptionEnforcement?;
    constructor(prisma: PrismaService, subscriptionEnforcement?: SubscriptionEnforcementService | undefined);
    findAll(workspaceId: string, query: QueryPlayersDto): Promise<{
        data: {
            id: string;
            workspaceId: string | null;
            scope: "GLOBAL_CATALOG" | "CLUB_PRIVATE";
            fullName: string;
            age: number | null;
            dateOfBirth: Date | null;
            nationality: string;
            primaryPosition: string;
            secondaryPositions: string[];
            heightCm: number | null;
            preferredFoot: import("@prisma/client").$Enums.PreferredFoot | null;
            marketValueEur: number | null;
            contractExpiresAt: Date | null;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
                country: string;
                competition: {
                    id: string;
                    name: string;
                    shortName: string | null;
                } | null;
            } | null;
            latestStat: {
                id: string;
                seasonLabel: string;
                competitionName: string;
                appearances: number | null;
                starts: number | null;
                minutesPlayed: number | null;
                goals: number | null;
                assists: number | null;
                per90Metrics: Prisma.JsonValue;
                percentiles: Prisma.JsonValue;
                scoutIqRating: number | null;
                sampleSizeSufficient: boolean;
                dataConfidence: number | null;
            } | null;
            dataTransparency: {
                dataSource: string;
                sourceUrl: string | null;
                isSynthetic: boolean;
                dataConfidence: number | null;
                dataUpdatedAt: Date | null;
            };
        }[];
        meta: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    createPrivatePlayer(workspaceId: string, dto: CreateClubPlayerDto): Promise<{
        imageUrl: string | null;
        seasonStats: {
            id: string;
            season: {
                id: string;
                label: string;
                isCurrent: boolean;
            };
            club: {
                id: string;
                name: string;
                shortName: string | null;
            };
            competition: {
                id: string;
                name: string;
                shortName: string | null;
            };
            rawStats: {
                appearances: number | null;
                starts: number | null;
                minutesPlayed: number | null;
                goals: number | null;
                assists: number | null;
                expectedGoals: number | null;
                expectedAssists: number | null;
                progressivePasses: number | null;
                progressiveCarries: number | null;
                pressures: number | null;
                interceptions: number | null;
                tacklesWon: number | null;
                aerialDuelsWon: number | null;
                aerialDuelsTotal: number | null;
            };
            per90Metrics: Prisma.JsonValue;
            percentiles: Prisma.JsonValue;
            scoutIqRating: number | null;
            sampleSizeSufficient: boolean;
            dataTransparency: {
                dataSource: string;
                isSynthetic: boolean;
                dataConfidence: number | null;
                updatedAt: Date;
            };
        }[];
        id: string;
        workspaceId: string | null;
        scope: "GLOBAL_CATALOG" | "CLUB_PRIVATE";
        fullName: string;
        age: number | null;
        dateOfBirth: Date | null;
        nationality: string;
        primaryPosition: string;
        secondaryPositions: string[];
        heightCm: number | null;
        preferredFoot: import("@prisma/client").$Enums.PreferredFoot | null;
        marketValueEur: number | null;
        contractExpiresAt: Date | null;
        currentClub: {
            id: string;
            name: string;
            shortName: string | null;
            country: string;
            competition: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
        } | null;
        latestStat: {
            id: string;
            seasonLabel: string;
            competitionName: string;
            appearances: number | null;
            starts: number | null;
            minutesPlayed: number | null;
            goals: number | null;
            assists: number | null;
            per90Metrics: Prisma.JsonValue;
            percentiles: Prisma.JsonValue;
            scoutIqRating: number | null;
            sampleSizeSufficient: boolean;
            dataConfidence: number | null;
        } | null;
        dataTransparency: {
            dataSource: string;
            sourceUrl: string | null;
            isSynthetic: boolean;
            dataConfidence: number | null;
            dataUpdatedAt: Date | null;
        };
    }>;
    findOne(id: string, workspaceId: string): Promise<{
        imageUrl: string | null;
        seasonStats: {
            id: string;
            season: {
                id: string;
                label: string;
                isCurrent: boolean;
            };
            club: {
                id: string;
                name: string;
                shortName: string | null;
            };
            competition: {
                id: string;
                name: string;
                shortName: string | null;
            };
            rawStats: {
                appearances: number | null;
                starts: number | null;
                minutesPlayed: number | null;
                goals: number | null;
                assists: number | null;
                expectedGoals: number | null;
                expectedAssists: number | null;
                progressivePasses: number | null;
                progressiveCarries: number | null;
                pressures: number | null;
                interceptions: number | null;
                tacklesWon: number | null;
                aerialDuelsWon: number | null;
                aerialDuelsTotal: number | null;
            };
            per90Metrics: Prisma.JsonValue;
            percentiles: Prisma.JsonValue;
            scoutIqRating: number | null;
            sampleSizeSufficient: boolean;
            dataTransparency: {
                dataSource: string;
                isSynthetic: boolean;
                dataConfidence: number | null;
                updatedAt: Date;
            };
        }[];
        id: string;
        workspaceId: string | null;
        scope: "GLOBAL_CATALOG" | "CLUB_PRIVATE";
        fullName: string;
        age: number | null;
        dateOfBirth: Date | null;
        nationality: string;
        primaryPosition: string;
        secondaryPositions: string[];
        heightCm: number | null;
        preferredFoot: import("@prisma/client").$Enums.PreferredFoot | null;
        marketValueEur: number | null;
        contractExpiresAt: Date | null;
        currentClub: {
            id: string;
            name: string;
            shortName: string | null;
            country: string;
            competition: {
                id: string;
                name: string;
                shortName: string | null;
            } | null;
        } | null;
        latestStat: {
            id: string;
            seasonLabel: string;
            competitionName: string;
            appearances: number | null;
            starts: number | null;
            minutesPlayed: number | null;
            goals: number | null;
            assists: number | null;
            per90Metrics: Prisma.JsonValue;
            percentiles: Prisma.JsonValue;
            scoutIqRating: number | null;
            sampleSizeSufficient: boolean;
            dataConfidence: number | null;
        } | null;
        dataTransparency: {
            dataSource: string;
            sourceUrl: string | null;
            isSynthetic: boolean;
            dataConfidence: number | null;
            dataUpdatedAt: Date | null;
        };
    }>;
    comparePlayers(ids: string[], workspaceId: string): Promise<{
        players: {
            imageUrl: string | null;
            seasonStats: {
                id: string;
                season: {
                    id: string;
                    label: string;
                    isCurrent: boolean;
                };
                club: {
                    id: string;
                    name: string;
                    shortName: string | null;
                };
                competition: {
                    id: string;
                    name: string;
                    shortName: string | null;
                };
                rawStats: {
                    appearances: number | null;
                    starts: number | null;
                    minutesPlayed: number | null;
                    goals: number | null;
                    assists: number | null;
                    expectedGoals: number | null;
                    expectedAssists: number | null;
                    progressivePasses: number | null;
                    progressiveCarries: number | null;
                    pressures: number | null;
                    interceptions: number | null;
                    tacklesWon: number | null;
                    aerialDuelsWon: number | null;
                    aerialDuelsTotal: number | null;
                };
                per90Metrics: Prisma.JsonValue;
                percentiles: Prisma.JsonValue;
                scoutIqRating: number | null;
                sampleSizeSufficient: boolean;
                dataTransparency: {
                    dataSource: string;
                    isSynthetic: boolean;
                    dataConfidence: number | null;
                    updatedAt: Date;
                };
            }[];
            id: string;
            workspaceId: string | null;
            scope: "GLOBAL_CATALOG" | "CLUB_PRIVATE";
            fullName: string;
            age: number | null;
            dateOfBirth: Date | null;
            nationality: string;
            primaryPosition: string;
            secondaryPositions: string[];
            heightCm: number | null;
            preferredFoot: import("@prisma/client").$Enums.PreferredFoot | null;
            marketValueEur: number | null;
            contractExpiresAt: Date | null;
            currentClub: {
                id: string;
                name: string;
                shortName: string | null;
                country: string;
                competition: {
                    id: string;
                    name: string;
                    shortName: string | null;
                } | null;
            } | null;
            latestStat: {
                id: string;
                seasonLabel: string;
                competitionName: string;
                appearances: number | null;
                starts: number | null;
                minutesPlayed: number | null;
                goals: number | null;
                assists: number | null;
                per90Metrics: Prisma.JsonValue;
                percentiles: Prisma.JsonValue;
                scoutIqRating: number | null;
                sampleSizeSufficient: boolean;
                dataConfidence: number | null;
            } | null;
            dataTransparency: {
                dataSource: string;
                sourceUrl: string | null;
                isSynthetic: boolean;
                dataConfidence: number | null;
                dataUpdatedAt: Date | null;
            };
        }[];
        comparisonContext: {
            count: number;
            minMinutesThreshold: number;
            hasLowSamplePlayer: boolean;
            positionsRepresented: string[];
        };
    }>;
    findSimilarPlayers(id: string, workspaceId: string, limit?: number): Promise<SimilarPlayersResponse>;
    getDiscoveryCohorts(workspaceId: string, scope?: PlayerScopeFilter, contractStatus?: ContractStatusFilter): Promise<DiscoveryCohortsResponse>;
    exportPlayerPdfDossier(playerId: string, workspaceMember: WorkspaceMemberContext, actorUserId?: string): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    private buildVisibilityWhere;
    private buildContractStatusWhere;
    private buildScopeWhere;
    private buildWhereClause;
    private buildSqlOrderBy;
    private serializeListItem;
    private serializeFullProfile;
}
