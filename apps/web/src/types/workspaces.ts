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
  | "MATCH_LOG_CREATED"
  | "PIPELINE_MOVED"
  | "MEMBER_ADDED"
  | "SUBSCRIPTION_UPDATED"
  | "WORKSPACE_UPDATED"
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

export type AnalyticsPipelineStage =
  | "IDENTIFIED"
  | "INITIAL_REVIEW"
  | "SCOUTING"
  | "SHORTLISTED"
  | "CONTACT"
  | "NEGOTIATION"
  | "SIGNED"
  | "REJECTED";

export type AnalyticsRecommendationType =
  | "RECOMMEND"
  | "SHORTLIST"
  | "WATCH"
  | "REJECT";

export interface WorkspaceDepartmentAnalyticsResponse {
  workspaceId: string;
  summary: {
    totalReports: number;
    completedAssignments: number;
    activeAssignments: number;
    completionRate: number;
    activePipelinePlayers: number;
    signedPlayers: number;
  };
  scoutPerformance: Array<{
    userId: string;
    fullName: string;
    role: WorkspaceRole;
    reportsWritten: number;
    assignmentsTotal: number;
    assignmentsCompleted: number;
    completionRate: number;
  }>;
  pipelineFunnel: Record<AnalyticsPipelineStage, number>;
  recommendations: {
    counts: Record<AnalyticsRecommendationType, number>;
    avgTechnical: number | null;
    avgTactical: number | null;
    avgPhysical: number | null;
    avgMental: number | null;
  };
  monthlyVelocity: Array<{
    month: string;
    reportsCount: number;
    completedAssignmentsCount: number;
  }>;
}
