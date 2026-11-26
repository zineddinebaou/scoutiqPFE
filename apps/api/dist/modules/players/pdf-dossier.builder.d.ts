export interface DossierStatSnapshot {
    seasonLabel: string;
    competitionName: string;
    appearances: number | null;
    starts: number | null;
    minutesPlayed: number | null;
    goals: number | null;
    assists: number | null;
    expectedGoals: number | null;
    expectedAssists: number | null;
    progressivePasses: number | null;
    tacklesWon: number | null;
    scoutIqRating: number | null;
    per90Metrics: Record<string, number> | null;
    sampleSizeSufficient: boolean;
}
export interface DossierReportItem {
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
    recommendation: string;
    isApproved: boolean;
    createdAt: Date;
    authorName: string;
}
export interface PlayerDossierPdfInput {
    workspaceName: string;
    exportedAt: Date;
    player: {
        id: string;
        fullName: string;
        age: number | null;
        nationality: string;
        clubName: string | null;
        primaryPosition: string;
        secondaryPositions: string[];
        preferredFoot: string | null;
        marketValueEur: number | null;
        dataSource: string;
        isSynthetic: boolean;
    };
    latestStat: DossierStatSnapshot | null;
    reports: DossierReportItem[];
}
export declare function buildPlayerDossierPdf(input: PlayerDossierPdfInput): Promise<Buffer>;
