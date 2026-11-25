import type { WorkspaceRole } from '@prisma/client';
export declare const ROLES_KEY = "workspace_roles";
export declare const Roles: (...roles: WorkspaceRole[]) => import("@nestjs/common").CustomDecorator<string>;
