import type { WorkspaceRole } from '@prisma/client';
import type { Request } from 'express';
export interface JwtPayload {
    sub: string;
    email: string;
    isSuperAdmin?: boolean;
}
export interface AuthenticatedUser {
    id: string;
    email: string;
    fullName: string;
    preferredLocale: string;
    isActive: boolean;
    isSuperAdmin?: boolean;
}
export interface WorkspaceSummary {
    id: string;
    name: string;
    slug: string;
    country: string | null;
    league?: string | null;
    isSynthetic: boolean;
    role: WorkspaceRole;
}
export interface WorkspaceMemberContext {
    id: string;
    workspaceId: string;
    userId: string;
    role: WorkspaceRole;
    workspace: {
        id: string;
        name: string;
        slug: string;
    };
}
export interface AuthenticatedRequest extends Request {
    user?: AuthenticatedUser;
    workspaceMember?: WorkspaceMemberContext;
}
