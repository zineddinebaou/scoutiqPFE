import { RecommendationType } from '@prisma/client';
export declare class CreateScoutingReportDto {
    playerId: string;
    assignmentId?: string;
    matchContext?: string;
    matchDate?: string;
    minutesObserved?: number;
    technicalRating?: number;
    tacticalRating?: number;
    physicalRating?: number;
    mentalRating?: number;
    overallRating?: number;
    strengths?: string;
    weaknesses?: string;
    overallAssessment?: string;
    recommendation: RecommendationType;
}
