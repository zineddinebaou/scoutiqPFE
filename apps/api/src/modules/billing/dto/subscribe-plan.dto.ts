import { PlanTier } from '@prisma/client';
import { IsIn } from 'class-validator';

export const SELF_SERVE_PLAN_TIERS = [
  PlanTier.SCOUT,
  PlanTier.AGENT,
  PlanTier.CLUB_STARTER,
  PlanTier.CLUB_PRO,
] as const;

export type SelfServePlanTier = (typeof SELF_SERVE_PLAN_TIERS)[number];

export class SubscribePlanDto {
  @IsIn(SELF_SERVE_PLAN_TIERS)
  planCode: SelfServePlanTier;
}
