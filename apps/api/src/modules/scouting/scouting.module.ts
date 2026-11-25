import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ScoutingController } from './scouting.controller.js';
import { ScoutingService } from './scouting.service.js';

/**
 * Scouting module boundary (Phase 6–7): tenant-private shortlists, reports, and pipeline.
 */
@Module({
  imports: [AuthModule],
  controllers: [ScoutingController],
  providers: [ScoutingService],
  exports: [ScoutingService],
})
export class ScoutingModule {}
