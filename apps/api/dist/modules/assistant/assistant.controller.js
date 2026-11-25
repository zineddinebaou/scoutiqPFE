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
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CurrentWorkspace } from '../../common/decorators/current-workspace.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { WorkspaceGuard } from '../../common/guards/workspace.guard.js';
import { AssistantService } from './assistant.service.js';
import { ChatAssistantDto } from './dto/chat-assistant.dto.js';
let AssistantController = class AssistantController {
    assistantService;
    constructor(assistantService) {
        this.assistantService = assistantService;
    }
    chat(workspaceId, dto) {
        return this.assistantService.chat(workspaceId, dto);
    }
};
__decorate([
    Post('chat'),
    __param(0, CurrentWorkspace('workspaceId')),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, ChatAssistantDto]),
    __metadata("design:returntype", Promise)
], AssistantController.prototype, "chat", null);
AssistantController = __decorate([
    Controller('assistant'),
    UseGuards(JwtAuthGuard, WorkspaceGuard),
    __metadata("design:paramtypes", [AssistantService])
], AssistantController);
export { AssistantController };
//# sourceMappingURL=assistant.controller.js.map