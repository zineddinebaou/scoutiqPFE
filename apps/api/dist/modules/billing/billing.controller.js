var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import { BillingService } from './billing.service.js';
import { SubscribePlanDto } from './dto/subscribe-plan.dto.js';
let BillingController = class BillingController {
    billingService;
    constructor(billingService) {
        this.billingService = billingService;
    }
    listPlans() {
        return this.billingService.listPlans();
    }
    getWorkspaceBilling(workspaceId) {
        return this.billingService.getWorkspaceBilling(workspaceId);
    }
    subscribe(workspaceId, actorUserId, dto) {
        return this.billingService.subscribeWorkspace(workspaceId, dto, actorUserId);
    }
};
__decorate([
    Get('plans'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "listPlans", null);
__decorate([
    Get('workspace'),
    UseGuards(JwtAuthGuard, WorkspaceGuard),
    __param(0, CurrentWorkspace('workspaceId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "getWorkspaceBilling", null);
__decorate([
    Post('subscribe'),
    UseGuards(JwtAuthGuard, WorkspaceGuard, RolesGuard),
    Roles(WorkspaceRole.CLUB_ADMIN),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, SubscribePlanDto]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "subscribe", null);
BillingController = __decorate([
    Controller('billing'),
    __metadata("design:paramtypes", [BillingService])
], BillingController);
export { BillingController };
//# sourceMappingURL=billing.controller.js.map