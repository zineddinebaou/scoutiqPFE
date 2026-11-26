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

export type WorkspaceActivityAction =
  | "ASSIGNMENT_CREATED"
  | "ASSIGNMENT_COMPLETED"
  | "REPORT_CREATED"
  | "PIPELINE_MOVED"
  | "MEMBER_ADDED"
  | "SUBSCRIPTION_UPDATED"
  | "DATA_EXPORTED"
  | string;

export interface WorkspaceActivityItem {
  id: string;
  workspaceId: string;
  actionType: WorkspaceActivityAction;
  entityTitle: string;
  entityLink: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  isRead: boolean;
  actor: {
    id: string;
    fullName: string;
    email: string;
  } | null;
}

export interface WorkspaceActivityResponse {
  items: WorkspaceActivityItem[];
  unreadCount: number;
}
