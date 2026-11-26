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

@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get('plans')
  listPlans() {
    return this.billingService.listPlans();
  }

  @Get('workspace')
  @UseGuards(JwtAuthGuard, WorkspaceGuard)
  getWorkspaceBilling(
    @CurrentWorkspace('workspaceId') workspaceId: string,
  ) {
    return this.billingService.getWorkspaceBilling(workspaceId);
  }

  @Post('subscribe')
  @UseGuards(JwtAuthGuard, WorkspaceGuard, RolesGuard)
  @Roles(WorkspaceRole.CLUB_ADMIN)
  subscribe(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @CurrentUser('id') actorUserId: string,
    @Body() dto: SubscribePlanDto,
  ) {
    return this.billingService.subscribeWorkspace(
      workspaceId,
      dto,
      actorUserId,
    );
  }
}
