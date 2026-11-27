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
import { IsArray, IsBoolean, IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, } from 'class-validator';
export class CreateAdminPlayerDto {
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
    IsString(),
    MinLength(2),
    MaxLength(120),
    __metadata("design:type", String)
], CreateAdminPlayerDto.prototype, "fullName", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(14),
    Max(50),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "age", void 0);
__decorate([
    IsString(),
    MinLength(2),
    MaxLength(80),
    __metadata("design:type", String)
], CreateAdminPlayerDto.prototype, "nationality", void 0);
__decorate([
    IsString(),
    MinLength(1),
    MaxLength(16),
    __metadata("design:type", String)
], CreateAdminPlayerDto.prototype, "primaryPosition", void 0);
__decorate([
    IsOptional(),
    IsArray(),
    IsString({ each: true }),
    __metadata("design:type", Array)
], CreateAdminPlayerDto.prototype, "secondaryPositions", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(140),
    Max(220),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "heightCm", void 0);
__decorate([
    IsOptional(),
    IsEnum(PreferredFoot),
    __metadata("design:type", String)
], CreateAdminPlayerDto.prototype, "preferredFoot", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(120),
    __metadata("design:type", String)
], CreateAdminPlayerDto.prototype, "clubName", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(120),
    __metadata("design:type", String)
], CreateAdminPlayerDto.prototype, "leagueName", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(80),
    __metadata("design:type", String)
], CreateAdminPlayerDto.prototype, "country", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "marketValueEur", void 0);
__decorate([
    IsOptional(),
    IsDateString(),
    __metadata("design:type", String)
], CreateAdminPlayerDto.prototype, "contractExpiresAt", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(120),
    __metadata("design:type", String)
], CreateAdminPlayerDto.prototype, "dataSource", void 0);
__decorate([
    IsOptional(),
    IsBoolean(),
    __metadata("design:type", Boolean)
], CreateAdminPlayerDto.prototype, "isSynthetic", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(32),
    __metadata("design:type", String)
], CreateAdminPlayerDto.prototype, "seasonLabel", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    Max(6000),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "minutesPlayed", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "goals", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "assists", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "expectedGoals", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "expectedAssists", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "progressivePasses", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "tacklesWon", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "interceptions", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "goalsPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "assistsPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "xgPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "xaPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "progressivePassesPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "tacklesWonPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "interceptionsPer90", void 0);
__decorate([
    Type(() => Number),
    IsOptional(),
    IsNumber(),
    Min(1),
    Max(100),
    __metadata("design:type", Number)
], CreateAdminPlayerDto.prototype, "scoutIqRating", void 0);
//# sourceMappingURL=create-admin-player.dto.js.map