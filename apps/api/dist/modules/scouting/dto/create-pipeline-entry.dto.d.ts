import { PipelineStage, PriorityLevel } from '@prisma/client';
export declare class CreatePipelineEntryDto {
    playerId: string;
    stage: PipelineStage;
    priority: PriorityLevel;
    assignedScoutId?: string;
    notes?: string;
}
