import { Module } from '@nestjs/common';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { AuthModule } from '../auth/auth.module.js';
import { ImportsController } from './imports.controller.js';
import { ImportsService } from './imports.service.js';

/**
 * Football Data Ingestion & CSV/JSON Importer module (Phase 9).
 */
@Module({
  imports: [AuthModule],
  controllers: [ImportsController],
  providers: [ImportsService, RolesGuard],
  exports: [ImportsService],
})
export class ImportsModule {}
