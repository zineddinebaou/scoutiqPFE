import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import { ImportPlayersDto } from './dto/import-players.dto.js';
import {
  type CsvTemplateResponse,
  type ImportPlayersSummary,
  ImportsService,
} from './imports.service.js';

@Controller('imports')
@UseGuards(JwtAuthGuard, WorkspaceGuard, RolesGuard)
export class ImportsController {
  constructor(private readonly importsService: ImportsService) {}

  @Get('template')
  getTemplate(): CsvTemplateResponse {
    return this.importsService.getCsvTemplate();
  }

  @Post('players')
  @Roles(
    WorkspaceRole.CLUB_ADMIN,
    WorkspaceRole.SPORTING_DIRECTOR,
    WorkspaceRole.ANALYST,
  )
  importPlayers(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Body() dto: ImportPlayersDto,
  ): Promise<ImportPlayersSummary> {
    return this.importsService.importPlayers(workspaceId, dto);
  }
}
