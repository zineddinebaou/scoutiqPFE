var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { RecommendationType } from '@prisma/client';
import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, } from 'class-validator';
export class CreateScoutingReportDto {
    playerId;
    assignmentId;
    matchContext;
    matchDate;
    minutesObserved;
    technicalRating;
    tacticalRating;
    physicalRating;
    mentalRating;
    overallRating;
    strengths;
    weaknesses;
    overallAssessment;
    recommendation;
}
__decorate([
    IsString(),
    MinLength(1),
    __metadata("design:type", String)
], CreateScoutingReportDto.prototype, "playerId", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MinLength(1),
    __metadata("design:type", String)
], CreateScoutingReportDto.prototype, "assignmentId", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(160),
    __metadata("design:type", String)
], CreateScoutingReportDto.prototype, "matchContext", void 0);
__decorate([
    IsOptional(),
    IsDateString(),
    __metadata("design:type", String)
], CreateScoutingReportDto.prototype, "matchDate", void 0);
__decorate([
    IsOptional(),
    IsInt(),
    Min(1),
    Max(130),
    __metadata("design:type", Number)
], CreateScoutingReportDto.prototype, "minutesObserved", void 0);
__decorate([
    IsOptional(),
    IsNumber(),
    Min(1),
    Max(10),
    __metadata("design:type", Number)
], CreateScoutingReportDto.prototype, "technicalRating", void 0);
__decorate([
    IsOptional(),
    IsNumber(),
    Min(1),
    Max(10),
    __metadata("design:type", Number)
], CreateScoutingReportDto.prototype, "tacticalRating", void 0);
__decorate([
    IsOptional(),
    IsNumber(),
    Min(1),
    Max(10),
    __metadata("design:type", Number)
], CreateScoutingReportDto.prototype, "physicalRating", void 0);
__decorate([
    IsOptional(),
    IsNumber(),
    Min(1),
    Max(10),
    __metadata("design:type", Number)
], CreateScoutingReportDto.prototype, "mentalRating", void 0);
__decorate([
    IsOptional(),
    IsNumber(),
    Min(1),
    Max(10),
    __metadata("design:type", Number)
], CreateScoutingReportDto.prototype, "overallRating", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(2000),
    __metadata("design:type", String)
], CreateScoutingReportDto.prototype, "strengths", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(2000),
    __metadata("design:type", String)
], CreateScoutingReportDto.prototype, "weaknesses", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(3000),
    __metadata("design:type", String)
], CreateScoutingReportDto.prototype, "overallAssessment", void 0);
__decorate([
    IsEnum(RecommendationType),
    __metadata("design:type", String)
], CreateScoutingReportDto.prototype, "recommendation", void 0);
//# sourceMappingURL=create-scouting-report.dto.js.map