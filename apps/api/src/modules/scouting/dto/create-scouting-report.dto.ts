import { RecommendationType } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateScoutingReportDto {
  @IsString()
  @MinLength(1)
  playerId: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  assignmentId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  matchContext?: string;

  @IsOptional()
  @IsDateString()
  matchDate?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(130)
  minutesObserved?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  technicalRating?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  tacticalRating?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  physicalRating?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  mentalRating?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  overallRating?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  strengths?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  weaknesses?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  overallAssessment?: string;

  @IsEnum(RecommendationType)
  recommendation: RecommendationType;
}
