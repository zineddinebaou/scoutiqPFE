import { PreferredFoot } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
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
  ValidateIf,
} from 'class-validator';

export class UpdateAdminPlayerDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(14)
  @Max(50)
  age?: number;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  nationality?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(16)
  primaryPosition?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  secondaryPositions?: string[];

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(140)
  @Max(220)
  heightCm?: number;

  @IsOptional()
  @IsEnum(PreferredFoot)
  preferredFoot?: PreferredFoot;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  clubName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  leagueName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  country?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  marketValueEur?: number;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsDateString()
  contractExpiresAt?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  dataSource?: string;

  @IsOptional()
  @IsBoolean()
  isSynthetic?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  seasonLabel?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(6000)
  minutesPlayed?: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  goals?: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  assists?: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  expectedGoals?: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  expectedAssists?: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  progressivePasses?: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  tacklesWon?: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  interceptions?: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  goalsPer90?: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  assistsPer90?: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  xgPer90?: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  xaPer90?: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  progressivePassesPer90?: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  tacklesWonPer90?: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  interceptionsPer90?: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  scoutIqRating?: number;
}
