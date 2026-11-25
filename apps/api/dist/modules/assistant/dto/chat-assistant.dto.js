var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, } from 'class-validator';
export class ChatAssistantDto {
    message;
    locale = 'en';
}
__decorate([
    IsString(),
    IsNotEmpty(),
    MaxLength(2000),
    __metadata("design:type", String)
], ChatAssistantDto.prototype, "message", void 0);
__decorate([
    IsOptional(),
    IsIn(['en', 'fr', 'ar']),
    __metadata("design:type", String)
], ChatAssistantDto.prototype, "locale", void 0);
//# sourceMappingURL=chat-assistant.dto.js.map