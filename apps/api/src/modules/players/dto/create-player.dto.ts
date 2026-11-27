import { PreferredFoot } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateClubPlayerDto {
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(14)
  @Max(50)
  age?: number;

  @IsString()
  @IsNotEmpty()
  nationality!: string;

  @IsString()
  @IsNotEmpty()
  primaryPosition!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  secondaryPositions?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(140)
  @Max(220)
  heightCm?: number;

  @IsOptional()
  @IsEnum(PreferredFoot)
  preferredFoot?: PreferredFoot;

  @IsOptional()
  @IsString()
  clubName?: string;

  @IsOptional()
  @IsString()
  leagueName?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  marketValueEur?: number;

  @IsOptional()
  @IsDateString()
  contractExpiresAt?: string;

  @IsOptional()
  @IsString()
  dataSource?: string;

  @IsOptional()
  @IsBoolean()
  isSynthetic?: boolean;

  @IsOptional()
  @IsString()
  seasonLabel?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(6000)
  minutesPlayed?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  goals?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  assists?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  scoutIqRating?: number;
}
