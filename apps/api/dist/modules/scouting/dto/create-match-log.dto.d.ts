import { MatchVenue, ScoutingMode } from '@prisma/client';
export declare class CreateMatchLogDto {
    playerId: string;
    opponent: string;
    competition: string;
    matchDate: string;
    venue: MatchVenue;
    scoutingMode: ScoutingMode;
    minutesPlayed: number;
    startedMatch: boolean;
    matchRating: number;
    tacticalNotes: string;
}
