import { IsOptional, IsString, MinLength } from 'class-validator';

export class QueryReportsDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  playerId?: string;
}
