import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { SuperAdminGuard } from '../../common/guards/super-admin.guard.js';
import type { UploadedCsvFile } from './admin-csv-import.service.js';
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

@Controller('admin')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  getOverview() {
    return this.adminService.getOverview();
  }

  @Get('workspaces')
  listWorkspaces(@Query() query: QueryAdminWorkspacesDto) {
    return this.adminService.listWorkspaces(query);
  }

  @Patch('workspaces/:id/subscription')
  updateWorkspaceSubscription(
    @Param('id') workspaceId: string,
    @CurrentUser('id') actorUserId: string,
    @Body() dto: UpdateWorkspaceSubscriptionDto,
  ) {
    return this.adminService.updateWorkspaceSubscription(
      workspaceId,
      dto,
      actorUserId,
    );
  }

  @Get('players')
  listPlayers(@Query() query: QueryAdminPlayersDto) {
    return this.adminService.listPlayers(query);
  }

  @Get('players/import/template')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header(
    'Content-Disposition',
    'attachment; filename="scoutiq-global-players-template.csv"',
  )
  downloadGlobalPlayersCsvTemplate(): string {
    return this.adminService.getGlobalPlayersCsvTemplate().csv;
  }

  @Post('players/import')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_CSV_BYTES },
      fileFilter: (_req, file, cb) => {
        const lowerName = (file.originalname || '').toLowerCase();
        const isCsvExtension = lowerName.endsWith('.csv');
        const isCsvMime = ALLOWED_CSV_MIME_TYPES.has(
          (file.mimetype || '').toLowerCase(),
        );
        if (!isCsvExtension && !isCsvMime) {
          cb(
            new BadRequestException('Only .csv files up to 5MB are allowed.'),
            false,
          );
          return;
        }
        cb(null, true);
      },
    }),
  )
  importGlobalPlayersCsv(@UploadedFile() file: UploadedCsvFile | undefined) {
    return this.adminService.importGlobalPlayersCsv(file);
  }

  @Post('players')
  createPlayer(@Body() dto: CreateAdminPlayerDto) {
    return this.adminService.createPlayer(dto);
  }

  @Patch('players/:id')
  updatePlayer(@Param('id') playerId: string, @Body() dto: UpdateAdminPlayerDto) {
    return this.adminService.updatePlayer(playerId, dto);
  }

  @Delete('players/:id')
  deletePlayer(@Param('id') playerId: string) {
    return this.adminService.deletePlayer(playerId);
  }
}
