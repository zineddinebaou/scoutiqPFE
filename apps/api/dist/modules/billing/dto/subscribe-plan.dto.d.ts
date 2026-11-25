export declare const SELF_SERVE_PLAN_TIERS: readonly ["SCOUT", "AGENT", "CLUB_STARTER", "CLUB_PRO"];
export type SelfServePlanTier = (typeof SELF_SERVE_PLAN_TIERS)[number];
export declare class SubscribePlanDto {
    planCode: SelfServePlanTier;
}
