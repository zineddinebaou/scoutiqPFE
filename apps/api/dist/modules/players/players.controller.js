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
import { Body, Controller, Get, Param, Post, Query, Res, UseGuards, } from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import { ComparePlayersDto } from './dto/compare-players.dto.js';
import { CreateClubPlayerDto } from './dto/create-player.dto.js';
import { QueryDiscoveryDto, QueryPlayersDto, QuerySimilarPlayersDto, } from './dto/query-players.dto.js';
import { PlayersService } from './players.service.js';
let PlayersController = class PlayersController {
    playersService;
    constructor(playersService) {
        this.playersService = playersService;
    }
    findAll(workspaceId, query) {
        return this.playersService.findAll(workspaceId, query);
    }
    createPrivatePlayer(workspaceId, dto) {
        return this.playersService.createPrivatePlayer(workspaceId, dto);
    }
    discovery(workspaceId, query) {
        return this.playersService.getDiscoveryCohorts(workspaceId, query.scope, query.contractStatus);
    }
    compare(workspaceId, query) {
        return this.playersService.comparePlayers(query.ids, workspaceId);
    }
    findSimilar(id, workspaceId, query) {
        return this.playersService.findSimilarPlayers(id, workspaceId, query.limit);
    }
    async exportPdf(id, workspaceMember, userId, res) {
        const { buffer, filename } = await this.playersService.exportPlayerPdfDossier(id, workspaceMember, userId);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Length', buffer.length);
        res.send(buffer);
    }
    findOne(workspaceId, id) {
        return this.playersService.findOne(id, workspaceId);
    }
};
__decorate([
    Get(),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, QueryPlayersDto]),
    __metadata("design:returntype", void 0)
], PlayersController.prototype, "findAll", null);
__decorate([
    Post(),
    UseGuards(RolesGuard),
    Roles(WorkspaceRole.CLUB_ADMIN, WorkspaceRole.SPORTING_DIRECTOR, WorkspaceRole.HEAD_SCOUT, WorkspaceRole.ANALYST),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, CreateClubPlayerDto]),
    __metadata("design:returntype", void 0)
], PlayersController.prototype, "createPrivatePlayer", null);
__decorate([
    Get('discovery'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, QueryDiscoveryDto]),
    __metadata("design:returntype", void 0)
], PlayersController.prototype, "discovery", null);
__decorate([
    Get('compare'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ComparePlayersDto]),
    __metadata("design:returntype", void 0)
], PlayersController.prototype, "compare", null);
__decorate([
    Get(':id/similar'),
    __param(0, Param('id')),
    __param(1, CurrentWorkspace('workspaceId')),
    __param(2, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, QuerySimilarPlayersDto]),
    __metadata("design:returntype", void 0)
], PlayersController.prototype, "findSimilar", null);
__decorate([
    Get(':id/export/pdf'),
    __param(0, Param('id')),
    __param(1, CurrentWorkspace()),
    __param(2, CurrentUser('id')),
    __param(3, Res()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, Object]),
    __metadata("design:returntype", Promise)
], PlayersController.prototype, "exportPdf", null);
__decorate([
    Get(':id'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Param('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], PlayersController.prototype, "findOne", null);
PlayersController = __decorate([
    Controller('players'),
    UseGuards(JwtAuthGuard, WorkspaceGuard),
    __metadata("design:paramtypes", [PlayersService])
], PlayersController);
export { PlayersController };
//# sourceMappingURL=players.controller.js.map