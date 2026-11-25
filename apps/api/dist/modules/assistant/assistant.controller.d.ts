import type { AssistantChatResponse } from './assistant.types.js';
import { AssistantService } from './assistant.service.js';
import { ChatAssistantDto } from './dto/chat-assistant.dto.js';
export declare class AssistantController {
    private readonly assistantService;
    constructor(assistantService: AssistantService);
    chat(workspaceId: string, dto: ChatAssistantDto): Promise<AssistantChatResponse>;
}
