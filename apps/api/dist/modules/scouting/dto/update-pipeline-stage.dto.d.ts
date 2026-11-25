import { PipelineStage, PriorityLevel } from '@prisma/client';
export declare class UpdatePipelineStageDto {
    stage: PipelineStage;
    priority?: PriorityLevel;
    notes?: string;
}
