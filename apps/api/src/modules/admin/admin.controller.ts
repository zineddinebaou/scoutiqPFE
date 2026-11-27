import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { SuperAdminGuard } from '../../common/guards/super-admin.guard.js';
import { AdminService } from './admin.service.js';
import { CreateAdminPlayerDto } from './dto/create-admin-player.dto.js';
import { QueryAdminPlayersDto } from './dto/query-admin-players.dto.js';
import { QueryAdminWorkspacesDto } from './dto/query-admin-workspaces.dto.js';
import { UpdateAdminPlayerDto } from './dto/update-admin-player.dto.js';
import { UpdateWorkspaceSubscriptionDto } from './dto/update-workspace-subscription.dto.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  getOverview() {
    return this.adminService.getOverview();
  }

  @Get('workspaces')
  listWorkspaces(@Query() query: QueryAdminWorkspacesDto) {
    return this.adminService.listWorkspaces(query);
  }

  @Patch('workspaces/:id/subscription')
  updateWorkspaceSubscription(
    @Param('id') workspaceId: string,
    @CurrentUser('id') actorUserId: string,
    @Body() dto: UpdateWorkspaceSubscriptionDto,
  ) {
    return this.adminService.updateWorkspaceSubscription(
      workspaceId,
      dto,
      actorUserId,
    );
  }

  @Get('players')
  listPlayers(@Query() query: QueryAdminPlayersDto) {
    return this.adminService.listPlayers(query);
  }

  @Post('players')
  createPlayer(@Body() dto: CreateAdminPlayerDto) {
    return this.adminService.createPlayer(dto);
  }

  @Patch('players/:id')
  updatePlayer(@Param('id') playerId: string, @Body() dto: UpdateAdminPlayerDto) {
    return this.adminService.updatePlayer(playerId, dto);
  }

  @Delete('players/:id')
  deletePlayer(@Param('id') playerId: string) {
    return this.adminService.deletePlayer(playerId);
  }
}
