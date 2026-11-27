import { PreferredFoot } from '@prisma/client';
export declare class CreateClubPlayerDto {
    fullName: string;
    age?: number;
    nationality: string;
    primaryPosition: string;
    secondaryPositions?: string[];
    heightCm?: number;
    preferredFoot?: PreferredFoot;
    clubName?: string;
    leagueName?: string;
    marketValueEur?: number;
    contractExpiresAt?: string;
    dataSource?: string;
    isSynthetic?: boolean;
    seasonLabel?: string;
    minutesPlayed?: number;
    goals?: number;
    assists?: number;
    scoutIqRating?: number;
}
