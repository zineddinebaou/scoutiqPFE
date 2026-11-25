import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthenticatedRequest } from '../types/auth.types.js';

@Injectable()
export class WorkspaceGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user?.id) {
      throw new UnauthorizedException('Authenticated user context is missing.');
    }

    const rawHeader = request.headers['x-workspace-id'];
    const workspaceId =
      typeof rawHeader === 'string' ? rawHeader.trim() : '';

    if (!workspaceId) {
      throw new ForbiddenException(
        'Missing required x-workspace-id request header.',
      );
    }

    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: user.id,
        },
      },
      include: {
        workspace: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You do not have access to the requested workspace.',
      );
    }

    request.workspaceMember = {
      id: membership.id,
      workspaceId: membership.workspaceId,
      userId: membership.userId,
      role: membership.role,
      workspace: membership.workspace,
    };

    return true;
  }
}
