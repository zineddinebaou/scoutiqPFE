import { PlanTier } from '@prisma/client';
export declare class RegisterDto {
    email: string;
    password: string;
    fullName: string;
    clubName: string;
    preferredLocale?: 'en' | 'fr' | 'ar';
    planCode?: PlanTier;
}
