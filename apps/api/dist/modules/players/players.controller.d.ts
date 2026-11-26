import type { Response } from 'express';
import type { WorkspaceMemberContext } from '../../common/types/auth.types.js';
import { ComparePlayersDto } from './dto/compare-players.dto.js';
import { QueryPlayersDto } from './dto/query-players.dto.js';
import { PlayersService } from './players.service.js';
export declare class PlayersController {
    private readonly playersService;
    constructor(playersService: PlayersService);
    findAll(query: QueryPlayersDto): Promise<{
        data: {
            id: string;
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
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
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
    discovery(): Promise<import("./players.service.js").DiscoveryCohortsResponse>;
    compare(query: ComparePlayersDto): Promise<{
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
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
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
                per90Metrics: import("@prisma/client/runtime/client").JsonValue;
                percentiles: import("@prisma/client/runtime/client").JsonValue;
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
    exportPdf(id: string, workspaceMember: WorkspaceMemberContext, userId: string, res: Response): Promise<void>;
    findOne(id: string): Promise<{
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
            per90Metrics: import("@prisma/client/runtime/client").JsonValue;
            percentiles: import("@prisma/client/runtime/client").JsonValue;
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
            per90Metrics: import("@prisma/client/runtime/client").JsonValue;
            percentiles: import("@prisma/client/runtime/client").JsonValue;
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
}
