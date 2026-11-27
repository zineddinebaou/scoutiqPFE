import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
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

@Controller('workspaces')
@UseGuards(JwtAuthGuard, WorkspaceGuard, RolesGuard)
export class WorkspacesController {
  constructor(
    private readonly workspacesService: WorkspacesService,
    private readonly activityService: ActivityService,
    private readonly analyticsService: WorkspaceAnalyticsService,
  ) {}

  @Get('current/usage')
  getCurrentUsage(@CurrentWorkspace('workspaceId') workspaceId: string) {
    return this.workspacesService.getCurrentUsage(workspaceId);
  }

  @Patch('current')
  @Roles(WorkspaceRole.CLUB_ADMIN, WorkspaceRole.SPORTING_DIRECTOR)
  updateCurrentWorkspace(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @CurrentUser('id') actorUserId: string,
    @Body() dto: UpdateWorkspaceDto,
  ) {
    return this.workspacesService.updateCurrentWorkspace(
      workspaceId,
      dto,
      actorUserId,
    );
  }

  @Get('analytics')
  @Roles(
    WorkspaceRole.CLUB_ADMIN,
    WorkspaceRole.SPORTING_DIRECTOR,
    WorkspaceRole.HEAD_SCOUT,
    WorkspaceRole.ANALYST,
  )
  getDepartmentAnalytics(@CurrentWorkspace('workspaceId') workspaceId: string) {
    return this.analyticsService.getDepartmentAnalytics(workspaceId);
  }

  @Get('members')
  listMembers(@CurrentWorkspace('workspaceId') workspaceId: string) {
    return this.workspacesService.listMembers(workspaceId);
  }

  @Post('members')
  @Roles(WorkspaceRole.CLUB_ADMIN, WorkspaceRole.SPORTING_DIRECTOR)
  addMember(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @CurrentUser('id') actorUserId: string,
    @Body() dto: AddWorkspaceMemberDto,
  ) {
    return this.workspacesService.addMember(workspaceId, dto, actorUserId);
  }

  @Patch('members/:memberId/role')
  @Roles(WorkspaceRole.CLUB_ADMIN)
  updateMemberRole(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Param('memberId') memberId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.workspacesService.updateMemberRole(workspaceId, memberId, dto);
  }

  @Delete('members/:memberId')
  @Roles(WorkspaceRole.CLUB_ADMIN)
  removeMember(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Param('memberId') memberId: string,
  ) {
    return this.workspacesService.removeMember(workspaceId, memberId);
  }

  @Get('activity')
  listActivity(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.activityService.listRecent(workspaceId, userId);
  }

  @Patch('activity/read-all')
  markAllActivityRead(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.activityService.markAllRead(workspaceId, userId);
  }
}
