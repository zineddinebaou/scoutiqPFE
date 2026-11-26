import { MatchVenue, ScoutingMode } from '@prisma/client';
import { Type } from 'class-transformer';
import {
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
} from 'class-validator';

export class CreateMatchLogDto {
  @IsString()
  @MinLength(1)
  playerId: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  opponent: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  competition: string;

  @IsDateString()
  matchDate: string;

  @IsOptional()
  @IsEnum(MatchVenue)
  venue: MatchVenue = MatchVenue.HOME;

  @IsOptional()
  @IsEnum(ScoutingMode)
  scoutingMode: ScoutingMode = ScoutingMode.LIVE_STADIUM;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(130)
  minutesPlayed: number;

  @IsOptional()
  @IsBoolean()
  startedMatch: boolean = true;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(10)
  matchRating: number;

  @IsString()
  @MinLength(3)
  @MaxLength(4000)
  tacticalNotes: string;
}
