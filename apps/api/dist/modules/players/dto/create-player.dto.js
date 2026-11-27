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
import { IsArray, IsBoolean, IsDateString, IsEnum, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min, } from 'class-validator';
export class CreateClubPlayerDto {
    fullName;
    age;
    nationality;
    primaryPosition;
    secondaryPositions;
    heightCm;
    preferredFoot;
    clubName;
    leagueName;
    marketValueEur;
    contractExpiresAt;
    dataSource;
    isSynthetic;
    seasonLabel;
    minutesPlayed;
    goals;
    assists;
    scoutIqRating;
}
__decorate([
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], CreateClubPlayerDto.prototype, "fullName", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(14),
    Max(50),
    __metadata("design:type", Number)
], CreateClubPlayerDto.prototype, "age", void 0);
__decorate([
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], CreateClubPlayerDto.prototype, "nationality", void 0);
__decorate([
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], CreateClubPlayerDto.prototype, "primaryPosition", void 0);
__decorate([
    IsOptional(),
    IsArray(),
    IsString({ each: true }),
    __metadata("design:type", Array)
], CreateClubPlayerDto.prototype, "secondaryPositions", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(140),
    Max(220),
    __metadata("design:type", Number)
], CreateClubPlayerDto.prototype, "heightCm", void 0);
__decorate([
    IsOptional(),
    IsEnum(PreferredFoot),
    __metadata("design:type", String)
], CreateClubPlayerDto.prototype, "preferredFoot", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateClubPlayerDto.prototype, "clubName", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateClubPlayerDto.prototype, "leagueName", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateClubPlayerDto.prototype, "marketValueEur", void 0);
__decorate([
    IsOptional(),
    IsDateString(),
    __metadata("design:type", String)
], CreateClubPlayerDto.prototype, "contractExpiresAt", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateClubPlayerDto.prototype, "dataSource", void 0);
__decorate([
    IsOptional(),
    IsBoolean(),
    __metadata("design:type", Boolean)
], CreateClubPlayerDto.prototype, "isSynthetic", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateClubPlayerDto.prototype, "seasonLabel", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(0),
    Max(6000),
    __metadata("design:type", Number)
], CreateClubPlayerDto.prototype, "minutesPlayed", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateClubPlayerDto.prototype, "goals", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateClubPlayerDto.prototype, "assists", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsNumber(),
    Min(0),
    Max(100),
    __metadata("design:type", Number)
], CreateClubPlayerDto.prototype, "scoutIqRating", void 0);
//# sourceMappingURL=create-player.dto.js.map