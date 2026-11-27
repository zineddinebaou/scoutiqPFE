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
import { IsIn, IsInt, IsOptional, IsString, Max, Min, } from 'class-validator';
export const PLAYER_SORT_FIELDS = [
    'fullName',
    'age',
    'minutesPlayed',
    'scoutIqRating',
    'marketValueEur',
];
export const PLAYER_SCOPE_FILTERS = ['ALL', 'GLOBAL', 'PRIVATE'];
export const CONTRACT_STATUS_FILTERS = [
    'ALL',
    'EXPIRING_6M',
    'FREE_AGENT',
];
export class QueryDiscoveryDto {
    scope = 'ALL';
    contractStatus = 'ALL';
}
__decorate([
    IsOptional(),
    IsIn(PLAYER_SCOPE_FILTERS),
    __metadata("design:type", String)
], QueryDiscoveryDto.prototype, "scope", void 0);
__decorate([
    IsOptional(),
    IsIn(CONTRACT_STATUS_FILTERS),
    __metadata("design:type", String)
], QueryDiscoveryDto.prototype, "contractStatus", void 0);
export class QuerySimilarPlayersDto {
    limit = 5;
}
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    Max(20),
    __metadata("design:type", Object)
], QuerySimilarPlayersDto.prototype, "limit", void 0);
export class QueryPlayersDto {
    search;
    position;
    clubId;
    competitionId;
    nationality;
    minAge;
    maxAge;
    minMinutes;
    scope = 'ALL';
    contractStatus = 'ALL';
    sortBy = 'scoutIqRating';
    sortOrder = 'desc';
    page = 1;
    limit = 20;
}
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QueryPlayersDto.prototype, "search", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QueryPlayersDto.prototype, "position", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QueryPlayersDto.prototype, "clubId", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QueryPlayersDto.prototype, "competitionId", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QueryPlayersDto.prototype, "nationality", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(15),
    Max(45),
    __metadata("design:type", Number)
], QueryPlayersDto.prototype, "minAge", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(15),
    Max(45),
    __metadata("design:type", Number)
], QueryPlayersDto.prototype, "maxAge", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], QueryPlayersDto.prototype, "minMinutes", void 0);
__decorate([
    IsOptional(),
    IsIn(PLAYER_SCOPE_FILTERS),
    __metadata("design:type", String)
], QueryPlayersDto.prototype, "scope", void 0);
__decorate([
    IsOptional(),
    IsIn(CONTRACT_STATUS_FILTERS),
    __metadata("design:type", String)
], QueryPlayersDto.prototype, "contractStatus", void 0);
__decorate([
    IsOptional(),
    IsIn(PLAYER_SORT_FIELDS),
    __metadata("design:type", String)
], QueryPlayersDto.prototype, "sortBy", void 0);
__decorate([
    IsOptional(),
    IsIn(['asc', 'desc']),
    __metadata("design:type", String)
], QueryPlayersDto.prototype, "sortOrder", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Object)
], QueryPlayersDto.prototype, "page", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    Max(100),
    __metadata("design:type", Object)
], QueryPlayersDto.prototype, "limit", void 0);
//# sourceMappingURL=query-players.dto.js.map