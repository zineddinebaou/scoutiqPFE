var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { IsIn, IsObject, IsOptional, IsString, MaxLength, MinLength, } from 'class-validator';
export const TACTICAL_FORMATIONS = [
    '4-3-3',
    '4-2-3-1',
    '3-5-2',
    '4-4-2',
    '3-4-3',
    '4-1-4-1',
    '5-3-2',
    '4-3-2-1',
];
export class SaveTacticalLineupDto {
    id;
    name;
    formation;
    slots;
}
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SaveTacticalLineupDto.prototype, "id", void 0);
__decorate([
    IsString(),
    MinLength(2),
    MaxLength(120),
    __metadata("design:type", String)
], SaveTacticalLineupDto.prototype, "name", void 0);
__decorate([
    IsIn(TACTICAL_FORMATIONS),
    __metadata("design:type", String)
], SaveTacticalLineupDto.prototype, "formation", void 0);
__decorate([
    IsObject(),
    __metadata("design:type", Object)
], SaveTacticalLineupDto.prototype, "slots", void 0);
//# sourceMappingURL=save-tactical-lineup.dto.js.map