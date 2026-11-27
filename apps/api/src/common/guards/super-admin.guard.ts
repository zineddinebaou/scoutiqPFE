import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { isSuperAdminEmail } from '../config/super-admin.config.js';
import type { AuthenticatedRequest } from '../types/auth.types.js';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user?.email) {
      throw new UnauthorizedException('Authenticated user context is missing.');
    }

    if (!isSuperAdminEmail(user.email)) {
      throw new ForbiddenException(
        'Platform super-admin privileges are required to access this resource.',
      );
    }

    return true;
  }
}
