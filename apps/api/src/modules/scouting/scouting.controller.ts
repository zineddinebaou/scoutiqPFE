import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { WorkspaceRole } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import type { WorkspaceMemberContext } from '../../common/types/auth.types.js';
import { AddShortlistPlayerDto } from './dto/add-shortlist-player.dto.js';
import { CreateAssignmentDto } from './dto/create-assignment.dto.js';
import { CreateMatchLogDto } from './dto/create-match-log.dto.js';
import { CreateMatchScorecardDto } from './dto/create-match-scorecard.dto.js';
import { CreatePipelineEntryDto } from './dto/create-pipeline-entry.dto.js';
import { CreateScoutingReportDto } from './dto/create-scouting-report.dto.js';
import { CreateShortlistDto } from './dto/create-shortlist.dto.js';
import { QueryAssignmentsDto } from './dto/query-assignments.dto.js';
import { QueryMatchLogsDto } from './dto/query-match-logs.dto.js';
import { QueryMatchScorecardsDto } from './dto/query-match-scorecards.dto.js';
import { QueryReportsDto } from './dto/query-reports.dto.js';
import { SaveTacticalLineupDto } from './dto/save-tactical-lineup.dto.js';
import { UpdateAssignmentStatusDto } from './dto/update-assignment-status.dto.js';
import { UpdatePipelineStageDto } from './dto/update-pipeline-stage.dto.js';
import { ScoutingService } from './scouting.service.js';

@Controller('scouting')
@UseGuards(JwtAuthGuard, WorkspaceGuard, RolesGuard)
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

  @Get('shortlists/:id/export/csv')
  async exportShortlistCsv(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string,
    @Param('id') shortlistId: string,
    @Res() res: Response,
  ) {
    const { csv, filename } = await this.scoutingService.exportShortlistCsv(
      workspaceId,
      shortlistId,
      userId,
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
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
    @CurrentUser('id') userId: string,
    @Param('id') entryId: string,
    @Body() dto: UpdatePipelineStageDto,
  ) {
    return this.scoutingService.updatePipelineStage(
      workspaceId,
      entryId,
      dto,
      userId,
    );
  }

  // -------------------------------------------------------------------------
  // Scouting Assignments
  // -------------------------------------------------------------------------

  @Get('assignments')
  listAssignments(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Query() query: QueryAssignmentsDto,
  ) {
    return this.scoutingService.listAssignments(workspaceId, query);
  }

  @Post('assignments')
  @Roles(
    WorkspaceRole.CLUB_ADMIN,
    WorkspaceRole.SPORTING_DIRECTOR,
    WorkspaceRole.HEAD_SCOUT,
  )
  createAssignment(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateAssignmentDto,
  ) {
    return this.scoutingService.createAssignment(workspaceId, userId, dto);
  }

  @Patch('assignments/:id/status')
  updateAssignmentStatus(
    @CurrentWorkspace() workspaceMember: WorkspaceMemberContext,
    @Param('id') assignmentId: string,
    @Body() dto: UpdateAssignmentStatusDto,
  ) {
    return this.scoutingService.updateAssignmentStatus(
      workspaceMember,
      assignmentId,
      dto,
    );
  }

  // -------------------------------------------------------------------------
  // Match Scouting Logs
  // -------------------------------------------------------------------------

  @Get('match-logs')
  listMatchLogs(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Query() query: QueryMatchLogsDto,
  ) {
    return this.scoutingService.listMatchLogs(workspaceId, query);
  }

  @Post('match-logs')
  @Roles(
    WorkspaceRole.CLUB_ADMIN,
    WorkspaceRole.SPORTING_DIRECTOR,
    WorkspaceRole.HEAD_SCOUT,
    WorkspaceRole.SCOUT,
    WorkspaceRole.ANALYST,
  )
  createMatchLog(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateMatchLogDto,
  ) {
    return this.scoutingService.createMatchLog(workspaceId, userId, dto);
  }

  @Delete('match-logs/:id')
  deleteMatchLog(
    @CurrentWorkspace() workspaceMember: WorkspaceMemberContext,
    @Param('id') matchLogId: string,
  ) {
    return this.scoutingService.deleteMatchLog(workspaceMember, matchLogId);
  }

  // -------------------------------------------------------------------------
  // Live Match Scorecards (Mobile Stadium Mode)
  // -------------------------------------------------------------------------

  @Get('scorecards')
  listMatchScorecards(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Query() query: QueryMatchScorecardsDto,
  ) {
    return this.scoutingService.listMatchScorecards(workspaceId, query);
  }

  @Post('scorecards')
  @Roles(
    WorkspaceRole.CLUB_ADMIN,
    WorkspaceRole.SPORTING_DIRECTOR,
    WorkspaceRole.HEAD_SCOUT,
    WorkspaceRole.SCOUT,
    WorkspaceRole.ANALYST,
  )
  createMatchScorecard(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateMatchScorecardDto,
  ) {
    return this.scoutingService.createMatchScorecard(workspaceId, userId, dto);
  }

  // -------------------------------------------------------------------------
  // Tactical Pitch Lineups
  // -------------------------------------------------------------------------

  @Get('lineups')
  listTacticalLineups(@CurrentWorkspace('workspaceId') workspaceId: string) {
    return this.scoutingService.listTacticalLineups(workspaceId);
  }

  @Post('lineups')
  @Roles(
    WorkspaceRole.CLUB_ADMIN,
    WorkspaceRole.SPORTING_DIRECTOR,
    WorkspaceRole.HEAD_SCOUT,
    WorkspaceRole.SCOUT,
    WorkspaceRole.ANALYST,
  )
  saveTacticalLineup(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SaveTacticalLineupDto,
  ) {
    return this.scoutingService.saveTacticalLineup(workspaceId, userId, dto);
  }

  // -------------------------------------------------------------------------
  // Dashboard Intelligence Summary
  // -------------------------------------------------------------------------

  @Get('dashboard')
  getDashboard(@CurrentWorkspace('workspaceId') workspaceId: string) {
    return this.scoutingService.getDashboardSummary(workspaceId);
  }
}
