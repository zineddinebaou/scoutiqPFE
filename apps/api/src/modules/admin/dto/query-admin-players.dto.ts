import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const ADMIN_PLAYER_SCOPES = ['ALL', 'GLOBAL', 'PRIVATE'] as const;
export type AdminPlayerScopeFilter = (typeof ADMIN_PLAYER_SCOPES)[number];

export class QueryAdminPlayersDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  position?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  league?: string;

  @IsOptional()
  @IsIn(ADMIN_PLAYER_SCOPES)
  scope: AdminPlayerScopeFilter = 'ALL';

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page = 1;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}
