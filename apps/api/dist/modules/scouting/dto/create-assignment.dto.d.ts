import { PriorityLevel } from '@prisma/client';
export declare class CreateAssignmentDto {
    playerId: string;
    assignedToUserId: string;
    title: string;
    notes?: string;
    priority: PriorityLevel;
    dueDate?: string;
}
