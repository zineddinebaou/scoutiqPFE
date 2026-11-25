var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { AuthModule } from '../auth/auth.module.js';
import { ImportsController } from './imports.controller.js';
import { ImportsService } from './imports.service.js';
let ImportsModule = class ImportsModule {
};
ImportsModule = __decorate([
    Module({
        imports: [AuthModule],
        controllers: [ImportsController],
        providers: [ImportsService, RolesGuard],
        exports: [ImportsService],
    })
], ImportsModule);
export { ImportsModule };
//# sourceMappingURL=imports.module.js.map