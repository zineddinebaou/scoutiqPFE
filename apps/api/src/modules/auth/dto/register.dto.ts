import { PlanTier } from '@prisma/client';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  clubName: string;

  @IsOptional()
  @IsIn(['en', 'fr', 'ar'])
  preferredLocale?: 'en' | 'fr' | 'ar';

  @IsOptional()
  @IsIn([
    PlanTier.SCOUT,
    PlanTier.AGENT,
    PlanTier.CLUB_STARTER,
    PlanTier.CLUB_PRO,
  ])
  planCode?: PlanTier;
}
