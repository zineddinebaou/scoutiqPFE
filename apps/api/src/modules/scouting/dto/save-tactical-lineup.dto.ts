import {
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export const TACTICAL_FORMATIONS = [
  '4-3-3',
  '4-2-3-1',
  '3-5-2',
  '4-4-2',
  '3-4-3',
  '4-1-4-1',
  '5-3-2',
  '4-3-2-1',
] as const;
export type TacticalFormation = (typeof TACTICAL_FORMATIONS)[number];

export interface TacticalSlotAssignmentInput {
  primaryPlayerId?: string | null;
  backupPlayerId?: string | null;
}

export class SaveTacticalLineupDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @IsIn(TACTICAL_FORMATIONS)
  formation: TacticalFormation;

  @IsObject()
  slots: Record<string, TacticalSlotAssignmentInput>;
}
