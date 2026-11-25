import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import type { AssistantLocale } from '../assistant.types.js';

export class ChatAssistantDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  message: string;

  @IsOptional()
  @IsIn(['en', 'fr', 'ar'])
  locale?: AssistantLocale = 'en';
}
