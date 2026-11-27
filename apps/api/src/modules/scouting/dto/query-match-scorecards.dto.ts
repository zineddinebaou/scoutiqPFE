import { IsOptional, IsString } from 'class-validator';

export class QueryMatchScorecardsDto {
  @IsOptional()
  @IsString()
  playerId?: string;
}
