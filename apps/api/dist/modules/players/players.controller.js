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
import { Controller, Get, Param, Query, Res, UseGuards, } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import { ComparePlayersDto } from './dto/compare-players.dto.js';
import { QueryPlayersDto } from './dto/query-players.dto.js';
import { PlayersService } from './players.service.js';
let PlayersController = class PlayersController {
    playersService;
    constructor(playersService) {
        this.playersService = playersService;
    }
    findAll(query) {
        return this.playersService.findAll(query);
    }
    discovery() {
        return this.playersService.getDiscoveryCohorts();
    }
    compare(query) {
        return this.playersService.comparePlayers(query.ids);
    }
    async exportPdf(id, workspaceMember, userId, res) {
        const { buffer, filename } = await this.playersService.exportPlayerPdfDossier(id, workspaceMember, userId);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Length', buffer.length);
        res.send(buffer);
    }
    findOne(id) {
        return this.playersService.findOne(id);
    }
};
__decorate([
    Get(),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [QueryPlayersDto]),
    __metadata("design:returntype", void 0)
], PlayersController.prototype, "findAll", null);
__decorate([
    Get('discovery'),
    UseGuards(WorkspaceGuard),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PlayersController.prototype, "discovery", null);
__decorate([
    Get('compare'),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ComparePlayersDto]),
    __metadata("design:returntype", void 0)
], PlayersController.prototype, "compare", null);
__decorate([
    Get(':id/export/pdf'),
    UseGuards(WorkspaceGuard),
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
    __param(0, Param('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PlayersController.prototype, "findOne", null);
PlayersController = __decorate([
    Controller('players'),
    UseGuards(JwtAuthGuard),
    __metadata("design:paramtypes", [PlayersService])
], PlayersController);
export { PlayersController };
//# sourceMappingURL=players.controller.js.map