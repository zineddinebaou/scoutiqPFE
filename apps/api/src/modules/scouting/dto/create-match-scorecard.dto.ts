import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const SCORECARD_VERDICTS = ['SIGN', 'MONITOR', 'PASS'] as const;
export type ScorecardVerdict = (typeof SCORECARD_VERDICTS)[number];

export class CreateMatchScorecardDto {
  @IsString()
  @MinLength(1)
  playerId: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  matchTitle: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  opponent: string;

  @IsDateString()
  matchDate: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(130)
  minutesObserved: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(10)
  technicalRating: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(10)
  tacticalRating: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(10)
  physicalRating: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(10)
  mentalRating: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(10)
  overallRating?: number;

  @IsString()
  @MaxLength(2000)
  strengths: string;

  @IsString()
  @MaxLength(2000)
  weaknesses: string;

  @IsIn(SCORECARD_VERDICTS)
  verdict: ScorecardVerdict;
}
