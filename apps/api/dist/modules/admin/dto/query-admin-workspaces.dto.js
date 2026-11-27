var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { PlanTier, SubscriptionStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
export class QueryAdminWorkspacesDto {
    search;
    status;
    planCode;
}
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(120),
    __metadata("design:type", String)
], QueryAdminWorkspacesDto.prototype, "search", void 0);
__decorate([
    IsOptional(),
    IsEnum(SubscriptionStatus),
    __metadata("design:type", String)
], QueryAdminWorkspacesDto.prototype, "status", void 0);
__decorate([
    IsOptional(),
    IsEnum(PlanTier),
    __metadata("design:type", String)
], QueryAdminWorkspacesDto.prototype, "planCode", void 0);
//# sourceMappingURL=query-admin-workspaces.dto.js.map