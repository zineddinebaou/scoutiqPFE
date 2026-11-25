var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { PipelineStage, PriorityLevel } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength, } from 'class-validator';
export class CreatePipelineEntryDto {
    playerId;
    stage = PipelineStage.IDENTIFIED;
    priority = PriorityLevel.MEDIUM;
    assignedScoutId;
    notes;
}
__decorate([
    IsString(),
    MinLength(1),
    __metadata("design:type", String)
], CreatePipelineEntryDto.prototype, "playerId", void 0);
__decorate([
    IsOptional(),
    IsEnum(PipelineStage),
    __metadata("design:type", String)
], CreatePipelineEntryDto.prototype, "stage", void 0);
__decorate([
    IsOptional(),
    IsEnum(PriorityLevel),
    __metadata("design:type", String)
], CreatePipelineEntryDto.prototype, "priority", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MinLength(1),
    __metadata("design:type", String)
], CreatePipelineEntryDto.prototype, "assignedScoutId", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(1000),
    __metadata("design:type", String)
], CreatePipelineEntryDto.prototype, "notes", void 0);
//# sourceMappingURL=create-pipeline-entry.dto.js.map