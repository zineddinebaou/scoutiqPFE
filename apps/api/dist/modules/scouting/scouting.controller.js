var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res, UseGuards, } from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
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
let ScoutingController = class ScoutingController {
    scoutingService;
    constructor(scoutingService) {
        this.scoutingService = scoutingService;
    }
    createShortlist(workspaceId, userId, dto) {
        return this.scoutingService.createShortlist(workspaceId, userId, dto);
    }
    listShortlists(workspaceId) {
        return this.scoutingService.listShortlists(workspaceId);
    }
    addPlayerToShortlist(workspaceId, shortlistId, dto) {
        return this.scoutingService.addPlayerToShortlist(workspaceId, shortlistId, dto);
    }
    removePlayerFromShortlist(workspaceId, shortlistId, playerId) {
        return this.scoutingService.removePlayerFromShortlist(workspaceId, shortlistId, playerId);
    }
    async exportShortlistCsv(workspaceId, userId, shortlistId, res) {
        const { csv, filename } = await this.scoutingService.exportShortlistCsv(workspaceId, shortlistId, userId);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(csv);
    }
    createReport(workspaceId, userId, dto) {
        return this.scoutingService.createReport(workspaceId, userId, dto);
    }
    listReports(workspaceId, query) {
        return this.scoutingService.listReports(workspaceId, query);
    }
    createPipelineEntry(workspaceId, dto) {
        return this.scoutingService.createPipelineEntry(workspaceId, dto);
    }
    listPipeline(workspaceId) {
        return this.scoutingService.listPipeline(workspaceId);
    }
    updatePipelineStage(workspaceId, userId, entryId, dto) {
        return this.scoutingService.updatePipelineStage(workspaceId, entryId, dto, userId);
    }
    listAssignments(workspaceId, query) {
        return this.scoutingService.listAssignments(workspaceId, query);
    }
    createAssignment(workspaceId, userId, dto) {
        return this.scoutingService.createAssignment(workspaceId, userId, dto);
    }
    updateAssignmentStatus(workspaceMember, assignmentId, dto) {
        return this.scoutingService.updateAssignmentStatus(workspaceMember, assignmentId, dto);
    }
    listMatchLogs(workspaceId, query) {
        return this.scoutingService.listMatchLogs(workspaceId, query);
    }
    createMatchLog(workspaceId, userId, dto) {
        return this.scoutingService.createMatchLog(workspaceId, userId, dto);
    }
    deleteMatchLog(workspaceMember, matchLogId) {
        return this.scoutingService.deleteMatchLog(workspaceMember, matchLogId);
    }
    listMatchScorecards(workspaceId, query) {
        return this.scoutingService.listMatchScorecards(workspaceId, query);
    }
    createMatchScorecard(workspaceId, userId, dto) {
        return this.scoutingService.createMatchScorecard(workspaceId, userId, dto);
    }
    listTacticalLineups(workspaceId) {
        return this.scoutingService.listTacticalLineups(workspaceId);
    }
    saveTacticalLineup(workspaceId, userId, dto) {
        return this.scoutingService.saveTacticalLineup(workspaceId, userId, dto);
    }
    getDashboard(workspaceId) {
        return this.scoutingService.getDashboardSummary(workspaceId);
    }
};
__decorate([
    Post('shortlists'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, CreateShortlistDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "createShortlist", null);
__decorate([
    Get('shortlists'),
    __param(0, CurrentWorkspace('workspaceId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "listShortlists", null);
__decorate([
    Post('shortlists/:id/players'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Param('id')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, AddShortlistPlayerDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "addPlayerToShortlist", null);
__decorate([
    Delete('shortlists/:id/players/:playerId'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Param('id')),
    __param(2, Param('playerId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "removePlayerFromShortlist", null);
__decorate([
    Get('shortlists/:id/export/csv'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __param(2, Param('id')),
    __param(3, Res()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, Object]),
    __metadata("design:returntype", Promise)
], ScoutingController.prototype, "exportShortlistCsv", null);
__decorate([
    Post('reports'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, CreateScoutingReportDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "createReport", null);
__decorate([
    Get('reports'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, QueryReportsDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "listReports", null);
__decorate([
    Post('pipeline'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, CreatePipelineEntryDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "createPipelineEntry", null);
__decorate([
    Get('pipeline'),
    __param(0, CurrentWorkspace('workspaceId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "listPipeline", null);
__decorate([
    Patch('pipeline/:id/stage'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __param(2, Param('id')),
    __param(3, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, UpdatePipelineStageDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "updatePipelineStage", null);
__decorate([
    Get('assignments'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, QueryAssignmentsDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "listAssignments", null);
__decorate([
    Post('assignments'),
    Roles(WorkspaceRole.CLUB_ADMIN, WorkspaceRole.SPORTING_DIRECTOR, WorkspaceRole.HEAD_SCOUT),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, CreateAssignmentDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "createAssignment", null);
__decorate([
    Patch('assignments/:id/status'),
    __param(0, CurrentWorkspace()),
    __param(1, Param('id')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, UpdateAssignmentStatusDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "updateAssignmentStatus", null);
__decorate([
    Get('match-logs'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, QueryMatchLogsDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "listMatchLogs", null);
__decorate([
    Post('match-logs'),
    Roles(WorkspaceRole.CLUB_ADMIN, WorkspaceRole.SPORTING_DIRECTOR, WorkspaceRole.HEAD_SCOUT, WorkspaceRole.SCOUT, WorkspaceRole.ANALYST),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, CreateMatchLogDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "createMatchLog", null);
__decorate([
    Delete('match-logs/:id'),
    __param(0, CurrentWorkspace()),
    __param(1, Param('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "deleteMatchLog", null);
__decorate([
    Get('scorecards'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, QueryMatchScorecardsDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "listMatchScorecards", null);
__decorate([
    Post('scorecards'),
    Roles(WorkspaceRole.CLUB_ADMIN, WorkspaceRole.SPORTING_DIRECTOR, WorkspaceRole.HEAD_SCOUT, WorkspaceRole.SCOUT, WorkspaceRole.ANALYST),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, CreateMatchScorecardDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "createMatchScorecard", null);
__decorate([
    Get('lineups'),
    __param(0, CurrentWorkspace('workspaceId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "listTacticalLineups", null);
__decorate([
    Post('lineups'),
    Roles(WorkspaceRole.CLUB_ADMIN, WorkspaceRole.SPORTING_DIRECTOR, WorkspaceRole.HEAD_SCOUT, WorkspaceRole.SCOUT, WorkspaceRole.ANALYST),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, CurrentUser('id')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, SaveTacticalLineupDto]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "saveTacticalLineup", null);
__decorate([
    Get('dashboard'),
    __param(0, CurrentWorkspace('workspaceId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ScoutingController.prototype, "getDashboard", null);
ScoutingController = __decorate([
    Controller('scouting'),
    UseGuards(JwtAuthGuard, WorkspaceGuard, RolesGuard),
    __metadata("design:paramtypes", [ScoutingService])
], ScoutingController);
export { ScoutingController };
//# sourceMappingURL=scouting.controller.js.map