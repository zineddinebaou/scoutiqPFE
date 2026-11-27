import { PlanTier, SubscriptionStatus } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdateWorkspaceSubscriptionDto {
  @IsOptional()
  @IsEnum(PlanTier)
  planCode?: PlanTier;

  @IsOptional()
  @IsEnum(SubscriptionStatus)
  status?: SubscriptionStatus;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  paymentStatus?: string;
}
