var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { ForbiddenException, Injectable, UnauthorizedException, } from '@nestjs/common';
import { isSuperAdminEmail } from '../config/super-admin.config.js';
let SuperAdminGuard = class SuperAdminGuard {
    canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        if (!user?.email) {
            throw new UnauthorizedException('Authenticated user context is missing.');
        }
        if (!isSuperAdminEmail(user.email)) {
            throw new ForbiddenException('Platform super-admin privileges are required to access this resource.');
        }
        return true;
    }
};
SuperAdminGuard = __decorate([
    Injectable()
], SuperAdminGuard);
export { SuperAdminGuard };
//# sourceMappingURL=super-admin.guard.js.map