import { Global, Module } from '@nestjs/common';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { AuthModule } from '../auth/auth.module.js';
import { ActivityService } from './activity.service.js';
import { WorkspaceAnalyticsService } from './workspace-analytics.service.js';
import { WorkspacesController } from './workspaces.controller.js';
import { WorkspacesService } from './workspaces.service.js';

/**
 * Workspaces module boundary (Phase 2+): club tenants, memberships, activity feed, analytics, and role guards.
 * Exported globally so domain modules record workspace-scoped activity without circular dependencies.
 */
@Global()
@Module({
  imports: [AuthModule],
  controllers: [WorkspacesController],
  providers: [
    WorkspacesService,
    ActivityService,
    WorkspaceAnalyticsService,
    RolesGuard,
  ],
  exports: [WorkspacesService, ActivityService, WorkspaceAnalyticsService],
})
export class WorkspacesModule {}
