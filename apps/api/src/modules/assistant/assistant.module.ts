import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AssistantController } from './assistant.controller.js';
import { AssistantService } from './assistant.service.js';

/**
 * Grounded AI Recruitment Assistant module (Phase 8):
 * read-only tool-calling over global player telemetry and workspace-isolated scouting data.
 */
@Module({
  imports: [AuthModule],
  controllers: [AssistantController],
  providers: [AssistantService],
  exports: [AssistantService],
})
export class AssistantModule {}
