import { PrismaService } from '../../prisma/prisma.service.js';
import type { AssistantChatResponse, AssistantLocale, ReferencedPlayerSummary } from './assistant.types.js';
import type { ChatAssistantDto } from './dto/chat-assistant.dto.js';
export declare class AssistantService {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    chat(workspaceId: string, dto: ChatAssistantDto): Promise<AssistantChatResponse>;
    private runGeminiToolLoop;
    private executeTool;
    private registerReferencedPlayer;
    private toolSearchPlayers;
    private toolGetPlayerDetails;
    private toolGetWorkspaceShortlists;
    private toolGetWorkspacePipeline;
    fallbackRespond(workspaceId: string, message: string, locale: AssistantLocale, referencedPlayersMap?: Map<string, ReferencedPlayerSummary>): Promise<AssistantChatResponse>;
    private extractSearchArgs;
    private formatSearchFallback;
    private formatPlayerDetailsFallback;
    private formatShortlistsFallback;
    private formatPipelineFallback;
}
