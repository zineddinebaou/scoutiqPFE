import { PriorityLevel } from '@prisma/client';
export declare class CreateShortlistDto {
    name: string;
    description?: string;
    priority: PriorityLevel;
}
