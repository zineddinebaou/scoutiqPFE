import type { WorkspaceRole } from "@/lib/auth-storage";

export interface WorkspaceMemberDto {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: WorkspaceRole;
  isActive: boolean;
  joinedAt: string;
}

export interface WorkspaceMembersResponse {
  members: WorkspaceMemberDto[];
  currentMembers: number;
  maxMembers: number | null;
}

export interface AddWorkspaceMemberPayload {
  email: string;
  fullName: string;
  role: WorkspaceRole;
  temporaryPassword?: string;
}

export interface AddedWorkspaceMemberResponse extends WorkspaceMemberDto {
  createdNewAccount: boolean;
}
