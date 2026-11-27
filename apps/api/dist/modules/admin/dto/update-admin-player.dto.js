var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { PreferredFoot } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf, } from 'class-validator';
export class UpdateAdminPlayerDto {
    fullName;
    age;
    nationality;
    primaryPosition;
    secondaryPositions;
    heightCm;
    preferredFoot;
    clubName;
    leagueName;
    country;
    marketValueEur;
    contractExpiresAt;
    dataSource;
    isSynthetic;
    seasonLabel;
    minutesPlayed;
    goals;
    assists;
    expectedGoals;
    expectedAssists;
    progressivePasses;
    tacklesWon;
    interceptions;
    goalsPer90;
    assistsPer90;
    xgPer90;
    xaPer90;
    progressivePassesPer90;
    tacklesWonPer90;
    interceptionsPer90;
    scoutIqRating;
}
__decorate([
    IsOptional(),
    IsString(),
    MinLength(2),
    MaxLength(120),
    __metadata("design:type", String)
], UpdateAdminPlayerDto.prototype, "fullName", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(14),
    Max(50),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "age", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MinLength(2),
    MaxLength(80),
    __metadata("design:type", String)
], UpdateAdminPlayerDto.prototype, "nationality", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MinLength(1),
    MaxLength(16),
    __metadata("design:type", String)
], UpdateAdminPlayerDto.prototype, "primaryPosition", void 0);
__decorate([
    IsOptional(),
    IsArray(),
    IsString({ each: true }),
    __metadata("design:type", Array)
], UpdateAdminPlayerDto.prototype, "secondaryPositions", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(140),
    Max(220),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "heightCm", void 0);
__decorate([
    IsOptional(),
    IsEnum(PreferredFoot),
    __metadata("design:type", String)
], UpdateAdminPlayerDto.prototype, "preferredFoot", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(120),
    __metadata("design:type", String)
], UpdateAdminPlayerDto.prototype, "clubName", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(120),
    __metadata("design:type", String)
], UpdateAdminPlayerDto.prototype, "leagueName", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(80),
    __metadata("design:type", String)
], UpdateAdminPlayerDto.prototype, "country", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "marketValueEur", void 0);
__decorate([
    IsOptional(),
    ValidateIf((_, value) => value !== null),
    IsDateString(),
    __metadata("design:type", Object)
], UpdateAdminPlayerDto.prototype, "contractExpiresAt", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(120),
    __metadata("design:type", String)
], UpdateAdminPlayerDto.prototype, "dataSource", void 0);
__decorate([
    IsOptional(),
    IsBoolean(),
    __metadata("design:type", Boolean)
], UpdateAdminPlayerDto.prototype, "isSynthetic", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(32),
    __metadata("design:type", String)
], UpdateAdminPlayerDto.prototype, "seasonLabel", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    Max(6000),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "minutesPlayed", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "goals", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "assists", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "expectedGoals", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "expectedAssists", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "progressivePasses", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "tacklesWon", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "interceptions", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "goalsPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "assistsPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "xgPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "xaPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "progressivePassesPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "tacklesWonPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "interceptionsPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(1),
    Max(100),
    __metadata("design:type", Number)
], UpdateAdminPlayerDto.prototype, "scoutIqRating", void 0);
//# sourceMappingURL=update-admin-player.dto.js.map