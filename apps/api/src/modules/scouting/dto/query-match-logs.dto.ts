import { IsOptional, IsString, MinLength } from 'class-validator';

export class QueryMatchLogsDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  playerId?: string;
}
