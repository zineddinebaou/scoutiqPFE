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
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateNested, } from 'class-validator';
export const IMPORTABLE_POSITIONS = [
    'CB',
    'LB',
    'RB',
    'CDM',
    'CM',
    'CAM',
    'RW',
    'LW',
    'ST',
];
export class ImportPlayerRecordDto {
    fullName;
    age;
    nationality;
    primaryPosition;
    clubName;
    competitionName;
    seasonLabel;
    appearances;
    starts;
    minutesPlayed;
    goals;
    assists;
    xg;
    xa;
    progressivePasses;
    progressiveCarries;
    tacklesWon;
    interceptions;
    aerialsWon;
    aerialsTotal;
    pressures;
    contractExpiresAt;
}
__decorate([
    IsString(),
    IsNotEmpty(),
    MaxLength(160),
    __metadata("design:type", String)
], ImportPlayerRecordDto.prototype, "fullName", void 0);
__decorate([
    IsOptional(),
    IsInt(),
    Min(14),
    Max(50),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "age", void 0);
__decorate([
    IsString(),
    IsNotEmpty(),
    MaxLength(80),
    __metadata("design:type", String)
], ImportPlayerRecordDto.prototype, "nationality", void 0);
__decorate([
    IsString(),
    IsIn(IMPORTABLE_POSITIONS),
    __metadata("design:type", String)
], ImportPlayerRecordDto.prototype, "primaryPosition", void 0);
__decorate([
    IsString(),
    IsNotEmpty(),
    MaxLength(160),
    __metadata("design:type", String)
], ImportPlayerRecordDto.prototype, "clubName", void 0);
__decorate([
    IsString(),
    IsNotEmpty(),
    MaxLength(160),
    __metadata("design:type", String)
], ImportPlayerRecordDto.prototype, "competitionName", void 0);
__decorate([
    IsString(),
    IsNotEmpty(),
    MaxLength(32),
    __metadata("design:type", String)
], ImportPlayerRecordDto.prototype, "seasonLabel", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "appearances", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "starts", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "minutesPlayed", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "goals", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "assists", void 0);
__decorate([
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "xg", void 0);
__decorate([
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "xa", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "progressivePasses", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "progressiveCarries", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "tacklesWon", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "interceptions", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "aerialsWon", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "aerialsTotal", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], ImportPlayerRecordDto.prototype, "pressures", void 0);
__decorate([
    IsOptional(),
    IsDateString(),
    __metadata("design:type", String)
], ImportPlayerRecordDto.prototype, "contractExpiresAt", void 0);
export class ImportPlayersDto {
    dataSource;
    sourceUrl;
    isSynthetic = false;
    records;
}
__decorate([
    IsString(),
    IsNotEmpty(),
    MaxLength(160),
    __metadata("design:type", String)
], ImportPlayersDto.prototype, "dataSource", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(500),
    __metadata("design:type", String)
], ImportPlayersDto.prototype, "sourceUrl", void 0);
__decorate([
    IsOptional(),
    IsBoolean(),
    __metadata("design:type", Boolean)
], ImportPlayersDto.prototype, "isSynthetic", void 0);
__decorate([
    IsArray(),
    ArrayMinSize(1),
    ArrayMaxSize(500),
    ValidateNested({ each: true }),
    Type(() => ImportPlayerRecordDto),
    __metadata("design:type", Array)
], ImportPlayersDto.prototype, "records", void 0);
//# sourceMappingURL=import-players.dto.js.map