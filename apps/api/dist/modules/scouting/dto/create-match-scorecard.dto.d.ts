export declare const SCORECARD_VERDICTS: readonly ["SIGN", "MONITOR", "PASS"];
export type ScorecardVerdict = (typeof SCORECARD_VERDICTS)[number];
export declare class CreateMatchScorecardDto {
    playerId: string;
    matchTitle: string;
    opponent: string;
    matchDate: string;
    minutesObserved: number;
    technicalRating: number;
    tacticalRating: number;
    physicalRating: number;
    mentalRating: number;
    overallRating?: number;
    strengths: string;
    weaknesses: string;
    verdict: ScorecardVerdict;
}
