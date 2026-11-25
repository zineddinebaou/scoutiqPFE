import { WorkspaceRole } from '@prisma/client';
export declare class AddWorkspaceMemberDto {
    email: string;
    fullName: string;
    role: WorkspaceRole;
    temporaryPassword?: string;
}
