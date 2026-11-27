export declare const TACTICAL_FORMATIONS: readonly ["4-3-3", "4-2-3-1", "3-5-2", "4-4-2", "3-4-3", "4-1-4-1", "5-3-2", "4-3-2-1"];
export type TacticalFormation = (typeof TACTICAL_FORMATIONS)[number];
export interface TacticalSlotAssignmentInput {
    primaryPlayerId?: string | null;
    backupPlayerId?: string | null;
}
export declare class SaveTacticalLineupDto {
    id?: string;
    name: string;
    formation: TacticalFormation;
    slots: Record<string, TacticalSlotAssignmentInput>;
}
