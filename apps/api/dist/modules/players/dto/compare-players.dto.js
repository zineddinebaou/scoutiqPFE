var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsString, MinLength, } from 'class-validator';
export class ComparePlayersDto {
    ids;
}
__decorate([
    Transform(({ value }) => {
        const rawList = Array.isArray(value)
            ? value
            : String(value ?? '').split(',');
        const normalized = rawList
            .map((item) => String(item).trim())
            .filter((item) => item.length > 0);
        return [...new Set(normalized)];
    }),
    IsArray(),
    ArrayMinSize(2, {
        message: 'Player comparison requires at least 2 distinct player IDs.',
    }),
    ArrayMaxSize(4, {
        message: 'Player comparison supports a maximum of 4 player IDs.',
    }),
    IsString({ each: true }),
    MinLength(1, { each: true }),
    __metadata("design:type", Array)
], ComparePlayersDto.prototype, "ids", void 0);
//# sourceMappingURL=compare-players.dto.js.map