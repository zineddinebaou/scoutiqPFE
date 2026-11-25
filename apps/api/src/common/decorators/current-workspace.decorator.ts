import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type {
  AuthenticatedRequest,
  WorkspaceMemberContext,
} from '../types/auth.types.js';

export const CurrentWorkspace = createParamDecorator(
  (
    data: keyof WorkspaceMemberContext | undefined,
    ctx: ExecutionContext,
  ):
    | WorkspaceMemberContext
    | WorkspaceMemberContext[keyof WorkspaceMemberContext]
    | undefined => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    const workspaceMember = request.workspaceMember;
    if (!workspaceMember) {
      return undefined;
    }
    return data ? workspaceMember[data] : workspaceMember;
  },
);
