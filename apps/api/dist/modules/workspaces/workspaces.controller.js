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
import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards, } from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import { ActivityService } from './activity.service.js';
import { AddWorkspaceMemberDto } from './dto/add-workspace-member.dto.js';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto.js';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';
import { WorkspaceAnalyticsService } from './workspace-analytics.service.js';
import { WorkspacesService } from './workspaces.service.js';
let WorkspacesController = class WorkspacesController {
    workspacesService;
    activityService;
    analyticsService;
    constructor(workspacesService, activityService, analyticsService) {
        this.workspacesService = workspacesService;
        this.activityService = activityService;
        this.analyticsService = analyticsService;
    }
    getCurrentUsage(workspaceId) {
        return this.workspacesService.getCurrentUsage(workspaceId);
    }
    updateCurrentWorkspace(workspaceId, actorUserId, dto) {
        return this.workspacesService.updateCurrentWorkspace(workspaceId, dto, actorUserId);
    }
    getDepartmentAnalytics(workspaceId) {
        return this.analyticsService.getDepartmentAnalytics(workspaceId);
    }
    listMembers(workspaceId) {
        return this.workspacesService.listMembers(workspaceId);
    }
    addMember(workspaceId, actorUserId, dto) {
        return this.workspacesService.addMember(workspaceId, dto, actorUserId);
    }
    updateMemberRole(workspaceId, memberId, dto) {
        return this.workspacesService.updateMemberRole(workspaceId, memberId, dto);
    }
    removeMember(workspaceId, memberId) {
        return this.workspacesService.removeMember(workspaceId, memberId);
    }
    listActivity(workspaceId, userId) {
        return this.activityService.listRecent(workspaceId, userId);
    }
    markAllActivityRead(workspaceId, userId) {
        return this.activityService.markAllRead(workspaceId, userId);
    }
};
__decorate([
    Get('current/usage'),
    __param(0, CurrentWorkspace('workspaceId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], WorkspacesController.prototype, "getCurrentUsage", null);
__decorate([
    Patch('current'),
    Roles(WorkspaceRole.CLUB_ADMIN, WorkspaceRole.SPORTING_DIRECTOR),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, UpdateWorkspaceDto]),
    __metadata("design:returntype", void 0)
], WorkspacesController.prototype, "updateCurrentWorkspace", null);
__decorate([
    Get('analytics'),
    Roles(WorkspaceRole.CLUB_ADMIN, WorkspaceRole.SPORTING_DIRECTOR, WorkspaceRole.HEAD_SCOUT, WorkspaceRole.ANALYST),
    __param(0, CurrentWorkspace('workspaceId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], WorkspacesController.prototype, "getDepartmentAnalytics", null);
__decorate([
    Get('members'),
    __param(0, CurrentWorkspace('workspaceId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], WorkspacesController.prototype, "listMembers", null);
__decorate([
    Post('members'),
    Roles(WorkspaceRole.CLUB_ADMIN, WorkspaceRole.SPORTING_DIRECTOR),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, AddWorkspaceMemberDto]),
    __metadata("design:returntype", void 0)
], WorkspacesController.prototype, "addMember", null);
__decorate([
    Patch('members/:memberId/role'),
    Roles(WorkspaceRole.CLUB_ADMIN),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Param('memberId')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, UpdateMemberRoleDto]),
    __metadata("design:returntype", void 0)
], WorkspacesController.prototype, "updateMemberRole", null);
__decorate([
    Delete('members/:memberId'),
    Roles(WorkspaceRole.CLUB_ADMIN),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Param('memberId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], WorkspacesController.prototype, "removeMember", null);
__decorate([
    Get('activity'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], WorkspacesController.prototype, "listActivity", null);
__decorate([
    Patch('activity/read-all'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], WorkspacesController.prototype, "markAllActivityRead", null);
WorkspacesController = __decorate([
    Controller('workspaces'),
    UseGuards(JwtAuthGuard, WorkspaceGuard, RolesGuard),
    __metadata("design:paramtypes", [WorkspacesService,
        ActivityService,
        WorkspaceAnalyticsService])
], WorkspacesController);
export { WorkspacesController };
//# sourceMappingURL=workspaces.controller.js.map