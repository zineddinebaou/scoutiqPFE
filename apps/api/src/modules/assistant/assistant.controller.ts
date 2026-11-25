import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import type { AssistantChatResponse } from './assistant.types.js';
import { AssistantService } from './assistant.service.js';
import { ChatAssistantDto } from './dto/chat-assistant.dto.js';

@Controller('assistant')
@UseGuards(JwtAuthGuard, WorkspaceGuard)
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Post('chat')
  chat(
    @CurrentWorkspace('workspaceId') workspaceId: string,
    @Body() dto: ChatAssistantDto,
  ): Promise<AssistantChatResponse> {
    return this.assistantService.chat(workspaceId, dto);
  }
}
