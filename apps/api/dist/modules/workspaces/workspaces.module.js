var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Global, Module } from '@nestjs/common';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { AuthModule } from '../auth/auth.module.js';
import { ActivityService } from './activity.service.js';
import { WorkspaceAnalyticsService } from './workspace-analytics.service.js';
import { WorkspacesController } from './workspaces.controller.js';
import { WorkspacesService } from './workspaces.service.js';
let WorkspacesModule = class WorkspacesModule {
};
WorkspacesModule = __decorate([
    Global(),
    Module({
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
], WorkspacesModule);
export { WorkspacesModule };
//# sourceMappingURL=workspaces.module.js.map