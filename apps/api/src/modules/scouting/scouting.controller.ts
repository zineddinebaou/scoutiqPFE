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
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import { AddShortlistPlayerDto } from './dto/add-shortlist-player.dto.js';
import { CreatePipelineEntryDto } from './dto/create-pipeline-entry.dto.js';
import { CreateScoutingReportDto } from './dto/create-scouting-report.dto.js';
import { CreateShortlistDto } from './dto/create-shortlist.dto.js';
import { QueryReportsDto } from './dto/query-reports.dto.js';
import { UpdatePipelineStageDto } from './dto/update-pipeline-stage.dto.js';
import { ScoutingService } from './scouting.service.js';

@Controller('scouting')
@UseGuards(JwtAuthGuard, WorkspaceGuard)
export class ScoutingController {
  constructor(private readonly scoutingService: ScoutingService) {}

  // -------------------------------------------------------------------------
  // Shortlists
  // -------------------------------------------------------------------------

  @Post('shortlists')
  createShortlist(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateShortlistDto,
  ) {
    return this.scoutingService.createShortlist(workspaceId, userId, dto);
  }

  @Get('shortlists')
  listShortlists(@CurrentWorkspace('workspaceId') workspaceId: string) {
    return this.scoutingService.listShortlists(workspaceId);
  }

  @Post('shortlists/:id/players')
  addPlayerToShortlist(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Param('id') shortlistId: string,
    @Body() dto: AddShortlistPlayerDto,
  ) {
    return this.scoutingService.addPlayerToShortlist(
      workspaceId,
      shortlistId,
      dto,
    );
  }

  @Delete('shortlists/:id/players/:playerId')
  removePlayerFromShortlist(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Param('id') shortlistId: string,
    @Param('playerId') playerId: string,
  ) {
    return this.scoutingService.removePlayerFromShortlist(
      workspaceId,
      shortlistId,
      playerId,
    );
  }

  // -------------------------------------------------------------------------
  // Scouting Reports
  // -------------------------------------------------------------------------

  @Post('reports')
  createReport(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateScoutingReportDto,
  ) {
    return this.scoutingService.createReport(workspaceId, userId, dto);
  }

  @Get('reports')
  listReports(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Query() query: QueryReportsDto,
  ) {
    return this.scoutingService.listReports(workspaceId, query);
  }

  // -------------------------------------------------------------------------
  // Recruitment Pipeline
  // -------------------------------------------------------------------------

  @Post('pipeline')
  createPipelineEntry(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Body() dto: CreatePipelineEntryDto,
  ) {
    return this.scoutingService.createPipelineEntry(workspaceId, dto);
  }

  @Get('pipeline')
  listPipeline(@CurrentWorkspace('workspaceId') workspaceId: string) {
    return this.scoutingService.listPipeline(workspaceId);
  }

  @Patch('pipeline/:id/stage')
  updatePipelineStage(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Param('id') entryId: string,
    @Body() dto: UpdatePipelineStageDto,
  ) {
    return this.scoutingService.updatePipelineStage(workspaceId, entryId, dto);
  }

  // -------------------------------------------------------------------------
  // Dashboard Intelligence Summary
  // -------------------------------------------------------------------------

  @Get('dashboard')
  getDashboard(@CurrentWorkspace('workspaceId') workspaceId: string) {
    return this.scoutingService.getDashboardSummary(workspaceId);
  }
}
