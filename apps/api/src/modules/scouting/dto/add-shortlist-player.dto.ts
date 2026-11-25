import { PriorityLevel } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class AddShortlistPlayerDto {
  @IsString()
  @MinLength(1)
  playerId: string;

  @IsOptional()
  @IsEnum(PriorityLevel)
  priority: PriorityLevel = PriorityLevel.MEDIUM;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
