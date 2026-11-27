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
import { BadRequestException, Body, Controller, Delete, Get, Header, Param, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors, } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { SuperAdminGuard } from '../../common/guards/super-admin.guard.js';
import { AdminService } from './admin.service.js';
import { CreateAdminPlayerDto } from './dto/create-admin-player.dto.js';
import { QueryAdminPlayersDto } from './dto/query-admin-players.dto.js';
import { QueryAdminWorkspacesDto } from './dto/query-admin-workspaces.dto.js';
import { UpdateAdminPlayerDto } from './dto/update-admin-player.dto.js';
import { UpdateWorkspaceSubscriptionDto } from './dto/update-workspace-subscription.dto.js';
const MAX_CSV_BYTES = 5 * 1024 * 1024;
const ALLOWED_CSV_MIME_TYPES = new Set([
    'text/csv',
    'application/csv',
    'application/vnd.ms-excel',
    'text/plain',
    'application/octet-stream',
]);
let AdminController = class AdminController {
    adminService;
    constructor(adminService) {
        this.adminService = adminService;
    }
    getOverview() {
        return this.adminService.getOverview();
    }
    listWorkspaces(query) {
        return this.adminService.listWorkspaces(query);
    }
    updateWorkspaceSubscription(workspaceId, actorUserId, dto) {
        return this.adminService.updateWorkspaceSubscription(workspaceId, dto, actorUserId);
    }
    listPlayers(query) {
        return this.adminService.listPlayers(query);
    }
    downloadGlobalPlayersCsvTemplate() {
        return this.adminService.getGlobalPlayersCsvTemplate().csv;
    }
    importGlobalPlayersCsv(file) {
        return this.adminService.importGlobalPlayersCsv(file);
    }
    createPlayer(dto) {
        return this.adminService.createPlayer(dto);
    }
    updatePlayer(playerId, dto) {
        return this.adminService.updatePlayer(playerId, dto);
    }
    deletePlayer(playerId) {
        return this.adminService.deletePlayer(playerId);
    }
};
__decorate([
    Get('overview'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getOverview", null);
__decorate([
    Get('workspaces'),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [QueryAdminWorkspacesDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listWorkspaces", null);
__decorate([
    Patch('workspaces/:id/subscription'),
    __param(0, Param('id')),
    __param(1, CurrentUser('id')),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, UpdateWorkspaceSubscriptionDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateWorkspaceSubscription", null);
__decorate([
    Get('players'),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [QueryAdminPlayersDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listPlayers", null);
__decorate([
    Get('players/import/template'),
    Header('Content-Type', 'text/csv; charset=utf-8'),
    Header('Content-Disposition', 'attachment; filename="scoutiq-global-players-template.csv"'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", String)
], AdminController.prototype, "downloadGlobalPlayersCsvTemplate", null);
__decorate([
    Post('players/import'),
    UseInterceptors(FileInterceptor('file', {
        limits: { fileSize: MAX_CSV_BYTES },
        fileFilter: (_req, file, cb) => {
            const lowerName = (file.originalname || '').toLowerCase();
            const isCsvExtension = lowerName.endsWith('.csv');
            const isCsvMime = ALLOWED_CSV_MIME_TYPES.has((file.mimetype || '').toLowerCase());
            if (!isCsvExtension && !isCsvMime) {
                cb(new BadRequestException('Only .csv files up to 5MB are allowed.'), false);
                return;
            }
            cb(null, true);
        },
    })),
    __param(0, UploadedFile()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "importGlobalPlayersCsv", null);
__decorate([
    Post('players'),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateAdminPlayerDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "createPlayer", null);
__decorate([
    Patch('players/:id'),
    __param(0, Param('id')),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, UpdateAdminPlayerDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updatePlayer", null);
__decorate([
    Delete('players/:id'),
    __param(0, Param('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "deletePlayer", null);
AdminController = __decorate([
    Controller('admin'),
    UseGuards(JwtAuthGuard, SuperAdminGuard),
    __metadata("design:paramtypes", [AdminService])
], AdminController);
export { AdminController };
//# sourceMappingURL=admin.controller.js.map