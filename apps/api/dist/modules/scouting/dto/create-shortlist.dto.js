var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { PriorityLevel } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength, } from 'class-validator';
export class CreateShortlistDto {
    name;
    description;
    priority = PriorityLevel.MEDIUM;
}
__decorate([
    IsString(),
    MinLength(2),
    MaxLength(120),
    __metadata("design:type", String)
], CreateShortlistDto.prototype, "name", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(500),
    __metadata("design:type", String)
], CreateShortlistDto.prototype, "description", void 0);
__decorate([
    IsOptional(),
    IsEnum(PriorityLevel),
    __metadata("design:type", String)
], CreateShortlistDto.prototype, "priority", void 0);
//# sourceMappingURL=create-shortlist.dto.js.map