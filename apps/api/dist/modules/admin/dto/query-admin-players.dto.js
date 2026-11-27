var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, } from 'class-validator';
export const ADMIN_PLAYER_SCOPES = ['ALL', 'GLOBAL', 'PRIVATE'];
export class QueryAdminPlayersDto {
    search;
    position;
    league;
    scope = 'ALL';
    page = 1;
    limit = 20;
}
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(120),
    __metadata("design:type", String)
], QueryAdminPlayersDto.prototype, "search", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(20),
    __metadata("design:type", String)
], QueryAdminPlayersDto.prototype, "position", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(120),
    __metadata("design:type", String)
], QueryAdminPlayersDto.prototype, "league", void 0);
__decorate([
    IsOptional(),
    IsIn(ADMIN_PLAYER_SCOPES),
    __metadata("design:type", String)
], QueryAdminPlayersDto.prototype, "scope", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(1),
    __metadata("design:type", Object)
], QueryAdminPlayersDto.prototype, "page", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(1),
    Max(100),
    __metadata("design:type", Object)
], QueryAdminPlayersDto.prototype, "limit", void 0);
//# sourceMappingURL=query-admin-players.dto.js.map