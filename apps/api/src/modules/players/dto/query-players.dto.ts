import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export const PLAYER_SORT_FIELDS = [
  'fullName',
  'age',
  'minutesPlayed',
  'scoutIqRating',
  'marketValueEur',
] as const;

export type PlayerSortField = (typeof PLAYER_SORT_FIELDS)[number];

export const PLAYER_SCOPE_FILTERS = ['ALL', 'GLOBAL', 'PRIVATE'] as const;

export type PlayerScopeFilter = (typeof PLAYER_SCOPE_FILTERS)[number];

export const CONTRACT_STATUS_FILTERS = [
  'ALL',
  'EXPIRING_6M',
  'FREE_AGENT',
] as const;

export type ContractStatusFilter = (typeof CONTRACT_STATUS_FILTERS)[number];

export class QueryDiscoveryDto {
  @IsOptional()
  @IsIn(PLAYER_SCOPE_FILTERS)
  scope: PlayerScopeFilter = 'ALL';

  @IsOptional()
  @IsIn(CONTRACT_STATUS_FILTERS)
  contractStatus: ContractStatusFilter = 'ALL';
}

export class QuerySimilarPlayersDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit = 5;
}

export class QueryPlayersDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  position?: string;

  @IsOptional()
  @IsString()
  clubId?: string;

  @IsOptional()
  @IsString()
  competitionId?: string;

  @IsOptional()
  @IsString()
  nationality?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(15)
  @Max(45)
  minAge?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(15)
  @Max(45)
  maxAge?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minMinutes?: number;

  @IsOptional()
  @IsIn(PLAYER_SCOPE_FILTERS)
  scope: PlayerScopeFilter = 'ALL';

  @IsOptional()
  @IsIn(CONTRACT_STATUS_FILTERS)
  contractStatus: ContractStatusFilter = 'ALL';

  @IsOptional()
  @IsIn(PLAYER_SORT_FIELDS)
  sortBy: PlayerSortField = 'scoutIqRating';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder: 'asc' | 'desc' = 'desc';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}
