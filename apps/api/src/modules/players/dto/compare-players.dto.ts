import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsString,
  MinLength,
} from 'class-validator';

export class ComparePlayersDto {
  @Transform(({ value }) => {
    const rawList = Array.isArray(value)
      ? value
      : String(value ?? '').split(',');
    const normalized = rawList
      .map((item) => String(item).trim())
      .filter((item) => item.length > 0);
    return [...new Set(normalized)];
  })
  @IsArray()
  @ArrayMinSize(2, {
    message: 'Player comparison requires at least 2 distinct player IDs.',
  })
  @ArrayMaxSize(4, {
    message: 'Player comparison supports a maximum of 4 player IDs.',
  })
  @IsString({ each: true })
  @MinLength(1, { each: true })
  ids: string[];
}
