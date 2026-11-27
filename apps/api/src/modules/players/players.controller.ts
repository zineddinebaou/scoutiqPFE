import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import type { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import type { WorkspaceMemberContext } from '../../common/types/auth.types.js';
import { ComparePlayersDto } from './dto/compare-players.dto.js';
import { CreateClubPlayerDto } from './dto/create-player.dto.js';
import {
  QueryDiscoveryDto,
  QueryPlayersDto,
  QuerySimilarPlayersDto,
} from './dto/query-players.dto.js';
import { PlayersService } from './players.service.js';

@Controller('players')
@UseGuards(JwtAuthGuard, WorkspaceGuard)
export class PlayersController {
  constructor(private readonly playersService: PlayersService) {}

  @Get()
  findAll(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Query() query: QueryPlayersDto,
  ) {
    return this.playersService.findAll(workspaceId, query);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(
    WorkspaceRole.CLUB_ADMIN,
    WorkspaceRole.SPORTING_DIRECTOR,
    WorkspaceRole.HEAD_SCOUT,
    WorkspaceRole.ANALYST,
  )
  createPrivatePlayer(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Body() dto: CreateClubPlayerDto,
  ) {
    return this.playersService.createPrivatePlayer(workspaceId, dto);
  }

  // Declared before :id so "discovery" is never captured as a player ID param
  @Get('discovery')
  discovery(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Query() query: QueryDiscoveryDto,
  ) {
    return this.playersService.getDiscoveryCohorts(
      workspaceId,
      query.scope,
      query.contractStatus,
    );
  }

  // Declared before :id so "compare" is never captured as a player ID param
  @Get('compare')
  compare(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Query() query: ComparePlayersDto,
  ) {
    return this.playersService.comparePlayers(query.ids, workspaceId);
  }

  @Get(':id/similar')
  findSimilar(
    @Param('id') id: string,
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Query() query: QuerySimilarPlayersDto,
  ) {
    return this.playersService.findSimilarPlayers(id, workspaceId, query.limit);
  }

  @Get(':id/export/pdf')
  async exportPdf(
    @Param('id') id: string,
    @CurrentWorkspace() workspaceMember: WorkspaceMemberContext,
    @CurrentUser('id') userId: string,
    @Res() res: Response,
  ) {
    const { buffer, filename } =
      await this.playersService.exportPlayerPdfDossier(
        id,
        workspaceMember,
        userId,
      );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', buffer.length);
    res.send(buffer);
  }

  @Get(':id')
  findOne(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Param('id') id: string,
  ) {
    return this.playersService.findOne(id, workspaceId);
  }
}
