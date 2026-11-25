import { PriorityLevel } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateAssignmentDto {
  @IsString()
  @MinLength(1)
  playerId: string;

  @IsString()
  @MinLength(1)
  assignedToUserId: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsOptional()
  @IsEnum(PriorityLevel)
  priority: PriorityLevel = PriorityLevel.MEDIUM;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
