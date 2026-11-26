import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import type { WorkspaceMemberContext } from '../../common/types/auth.types.js';
import { ComparePlayersDto } from './dto/compare-players.dto.js';
import { QueryPlayersDto } from './dto/query-players.dto.js';
import { PlayersService } from './players.service.js';

@Controller('players')
@UseGuards(JwtAuthGuard)
export class PlayersController {
  constructor(private readonly playersService: PlayersService) {}

  @Get()
  findAll(@Query() query: QueryPlayersDto) {
    return this.playersService.findAll(query);
  }

  // Declared before :id so "discovery" is never captured as a player ID param
  @Get('discovery')
  @UseGuards(WorkspaceGuard)
  discovery() {
    return this.playersService.getDiscoveryCohorts();
  }

  // Declared before :id so "compare" is never captured as a player ID param
  @Get('compare')
  compare(@Query() query: ComparePlayersDto) {
    return this.playersService.comparePlayers(query.ids);
  }

  @Get(':id/export/pdf')
  @UseGuards(WorkspaceGuard)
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
  findOne(@Param('id') id: string) {
    return this.playersService.findOne(id);
  }
}
