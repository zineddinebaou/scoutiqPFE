export declare const IMPORTABLE_POSITIONS: readonly ["CB", "LB", "RB", "CDM", "CM", "CAM", "RW", "LW", "ST"];
export type ImportablePosition = (typeof IMPORTABLE_POSITIONS)[number];
export declare class ImportPlayerRecordDto {
    fullName: string;
    age?: number;
    nationality: string;
    primaryPosition: ImportablePosition;
    clubName: string;
    competitionName: string;
    seasonLabel: string;
    appearances: number;
    starts: number;
    minutesPlayed: number;
    goals: number;
    assists: number;
    xg: number;
    xa: number;
    progressivePasses: number;
    progressiveCarries: number;
    tacklesWon: number;
    interceptions: number;
    aerialsWon: number;
    aerialsTotal: number;
    pressures: number;
    contractExpiresAt?: string;
}
export declare class ImportPlayersDto {
    dataSource: string;
    sourceUrl?: string;
    isSynthetic?: boolean;
    records: ImportPlayerRecordDto[];
}
