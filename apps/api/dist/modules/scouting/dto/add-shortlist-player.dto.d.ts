import { PriorityLevel } from '@prisma/client';
export declare class AddShortlistPlayerDto {
    playerId: string;
    priority: PriorityLevel;
    notes?: string;
}
