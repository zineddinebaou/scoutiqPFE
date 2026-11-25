import { PipelineStage, PriorityLevel } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreatePipelineEntryDto {
  @IsString()
  @MinLength(1)
  playerId: string;

  @IsOptional()
  @IsEnum(PipelineStage)
  stage: PipelineStage = PipelineStage.IDENTIFIED;

  @IsOptional()
  @IsEnum(PriorityLevel)
  priority: PriorityLevel = PriorityLevel.MEDIUM;

  @IsOptional()
  @IsString()
  @MinLength(1)
  assignedScoutId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
