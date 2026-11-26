var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { MatchVenue, ScoutingMode } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, } from 'class-validator';
export class CreateMatchLogDto {
    playerId;
    opponent;
    competition;
    matchDate;
    venue = MatchVenue.HOME;
    scoutingMode = ScoutingMode.LIVE_STADIUM;
    minutesPlayed;
    startedMatch = true;
    matchRating;
    tacticalNotes;
}
__decorate([
    IsString(),
    MinLength(1),
    __metadata("design:type", String)
], CreateMatchLogDto.prototype, "playerId", void 0);
__decorate([
    IsString(),
    MinLength(2),
    MaxLength(120),
    __metadata("design:type", String)
], CreateMatchLogDto.prototype, "opponent", void 0);
__decorate([
    IsString(),
    MinLength(2),
    MaxLength(120),
    __metadata("design:type", String)
], CreateMatchLogDto.prototype, "competition", void 0);
__decorate([
    IsDateString(),
    __metadata("design:type", String)
], CreateMatchLogDto.prototype, "matchDate", void 0);
__decorate([
    IsOptional(),
    IsEnum(MatchVenue),
    __metadata("design:type", String)
], CreateMatchLogDto.prototype, "venue", void 0);
__decorate([
    IsOptional(),
    IsEnum(ScoutingMode),
    __metadata("design:type", String)
], CreateMatchLogDto.prototype, "scoutingMode", void 0);
__decorate([
    Type(() => Number),
    IsInt(),
    Min(0),
    Max(130),
    __metadata("design:type", Number)
], CreateMatchLogDto.prototype, "minutesPlayed", void 0);
__decorate([
    IsOptional(),
    IsBoolean(),
    __metadata("design:type", Boolean)
], CreateMatchLogDto.prototype, "startedMatch", void 0);
__decorate([
    Type(() => Number),
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(1),
    Max(10),
    __metadata("design:type", Number)
], CreateMatchLogDto.prototype, "matchRating", void 0);
__decorate([
    IsString(),
    MinLength(3),
    MaxLength(4000),
    __metadata("design:type", String)
], CreateMatchLogDto.prototype, "tacticalNotes", void 0);
//# sourceMappingURL=create-match-log.dto.js.map