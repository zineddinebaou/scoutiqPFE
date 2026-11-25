import { AssignmentStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateAssignmentStatusDto {
  @IsEnum(AssignmentStatus)
  status: AssignmentStatus;
}
