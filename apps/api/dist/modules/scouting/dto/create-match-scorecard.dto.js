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
import { IsDateString, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, } from 'class-validator';
export const SCORECARD_VERDICTS = ['SIGN', 'MONITOR', 'PASS'];
export class CreateMatchScorecardDto {
    playerId;
    matchTitle;
    opponent;
    matchDate;
    minutesObserved;
    technicalRating;
    tacticalRating;
    physicalRating;
    mentalRating;
    overallRating;
    strengths;
    weaknesses;
    verdict;
}
__decorate([
    IsString(),
    MinLength(1),
    __metadata("design:type", String)
], CreateMatchScorecardDto.prototype, "playerId", void 0);
__decorate([
    IsString(),
    MinLength(2),
    MaxLength(160),
    __metadata("design:type", String)
], CreateMatchScorecardDto.prototype, "matchTitle", void 0);
__decorate([
    IsString(),
    MinLength(2),
    MaxLength(120),
    __metadata("design:type", String)
], CreateMatchScorecardDto.prototype, "opponent", void 0);
__decorate([
    IsDateString(),
    __metadata("design:type", String)
], CreateMatchScorecardDto.prototype, "matchDate", void 0);
__decorate([
    Type(() => Number),
    IsInt(),
    Min(0),
    Max(130),
    __metadata("design:type", Number)
], CreateMatchScorecardDto.prototype, "minutesObserved", void 0);
__decorate([
    Type(() => Number),
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(1),
    Max(10),
    __metadata("design:type", Number)
], CreateMatchScorecardDto.prototype, "technicalRating", void 0);
__decorate([
    Type(() => Number),
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(1),
    Max(10),
    __metadata("design:type", Number)
], CreateMatchScorecardDto.prototype, "tacticalRating", void 0);
__decorate([
    Type(() => Number),
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(1),
    Max(10),
    __metadata("design:type", Number)
], CreateMatchScorecardDto.prototype, "physicalRating", void 0);
__decorate([
    Type(() => Number),
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(1),
    Max(10),
    __metadata("design:type", Number)
], CreateMatchScorecardDto.prototype, "mentalRating", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(1),
    Max(10),
    __metadata("design:type", Number)
], CreateMatchScorecardDto.prototype, "overallRating", void 0);
__decorate([
    IsString(),
    MaxLength(2000),
    __metadata("design:type", String)
], CreateMatchScorecardDto.prototype, "strengths", void 0);
__decorate([
    IsString(),
    MaxLength(2000),
    __metadata("design:type", String)
], CreateMatchScorecardDto.prototype, "weaknesses", void 0);
__decorate([
    IsIn(SCORECARD_VERDICTS),
    __metadata("design:type", String)
], CreateMatchScorecardDto.prototype, "verdict", void 0);
//# sourceMappingURL=create-match-scorecard.dto.js.map