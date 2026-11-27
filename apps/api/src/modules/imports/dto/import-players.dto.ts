import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export const IMPORTABLE_POSITIONS = [
  'CB',
  'LB',
  'RB',
  'CDM',
  'CM',
  'CAM',
  'RW',
  'LW',
  'ST',
] as const;

export type ImportablePosition = (typeof IMPORTABLE_POSITIONS)[number];

export class ImportPlayerRecordDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  fullName: string;

  @IsOptional()
  @IsInt()
  @Min(14)
  @Max(50)
  age?: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  nationality: string;

  @IsString()
  @IsIn(IMPORTABLE_POSITIONS)
  primaryPosition: ImportablePosition;

  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  clubName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  competitionName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  seasonLabel: string;

  @IsInt()
  @Min(0)
  appearances: number;

  @IsInt()
  @Min(0)
  starts: number;

  @IsInt()
  @Min(0)
  minutesPlayed: number;

  @IsInt()
  @Min(0)
  goals: number;

  @IsInt()
  @Min(0)
  assists: number;

  @IsNumber()
  @Min(0)
  xg: number;

  @IsNumber()
  @Min(0)
  xa: number;

  @IsInt()
  @Min(0)
  progressivePasses: number;

  @IsInt()
  @Min(0)
  progressiveCarries: number;

  @IsInt()
  @Min(0)
  tacklesWon: number;

  @IsInt()
  @Min(0)
  interceptions: number;

  @IsInt()
  @Min(0)
  aerialsWon: number;

  @IsInt()
  @Min(0)
  aerialsTotal: number;

  @IsInt()
  @Min(0)
  pressures: number;

  @IsOptional()
  @IsDateString()
  contractExpiresAt?: string;
}

export class ImportPlayersDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  dataSource: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  sourceUrl?: string;

  @IsOptional()
  @IsBoolean()
  isSynthetic?: boolean = false;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => ImportPlayerRecordDto)
  records: ImportPlayerRecordDto[];
}
