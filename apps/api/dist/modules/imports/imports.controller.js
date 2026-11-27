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
import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import { ImportPlayersDto } from './dto/import-players.dto.js';
import { ImportsService, } from './imports.service.js';
let ImportsController = class ImportsController {
    importsService;
    constructor(importsService) {
        this.importsService = importsService;
    }
    getTemplate() {
        return this.importsService.getCsvTemplate();
    }
    importPlayers(workspaceId, dto) {
        return this.importsService.importPlayers(workspaceId, dto);
    }
};
__decorate([
    Get('template'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Object)
], ImportsController.prototype, "getTemplate", null);
__decorate([
    Post('players'),
    Roles(WorkspaceRole.CLUB_ADMIN, WorkspaceRole.SPORTING_DIRECTOR, WorkspaceRole.ANALYST),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ImportPlayersDto]),
    __metadata("design:returntype", Promise)
], ImportsController.prototype, "importPlayers", null);
ImportsController = __decorate([
    Controller('imports'),
    UseGuards(JwtAuthGuard, WorkspaceGuard, RolesGuard),
    __metadata("design:paramtypes", [ImportsService])
], ImportsController);
export { ImportsController };
//# sourceMappingURL=imports.controller.js.map