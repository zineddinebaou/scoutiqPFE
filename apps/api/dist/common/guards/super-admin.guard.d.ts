import { type CanActivate, type ExecutionContext } from '@nestjs/common';
export declare class SuperAdminGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean;
}
