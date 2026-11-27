import { Module } from '@nestjs/common';
import { SuperAdminGuard } from '../../common/guards/super-admin.guard.js';
import { AuthModule } from '../auth/auth.module.js';
import { ImportsModule } from '../imports/imports.module.js';
import { AdminCsvImportService } from './admin-csv-import.service.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';

/**
 * Platform Super Admin module: cross-workspace SaaS overview, subscription overrides, and global Player CRUD.
 */
@Module({
  imports: [AuthModule, ImportsModule],
  controllers: [AdminController],
  providers: [AdminService, AdminCsvImportService, SuperAdminGuard],
})
export class AdminModule {}
