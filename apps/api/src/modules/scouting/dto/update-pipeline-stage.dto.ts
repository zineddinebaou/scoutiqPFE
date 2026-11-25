import { PipelineStage, PriorityLevel } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdatePipelineStageDto {
  @IsEnum(PipelineStage)
  stage: PipelineStage;

  @IsOptional()
  @IsEnum(PriorityLevel)
  priority?: PriorityLevel;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
