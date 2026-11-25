var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Global, Module } from '@nestjs/common';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { AuthModule } from '../auth/auth.module.js';
import { BillingController } from './billing.controller.js';
import { BillingService } from './billing.service.js';
import { SubscriptionEnforcementService } from './subscription-enforcement.service.js';
let BillingModule = class BillingModule {
};
BillingModule = __decorate([
    Global(),
    Module({
        imports: [AuthModule],
        controllers: [BillingController],
        providers: [BillingService, SubscriptionEnforcementService, RolesGuard],
        exports: [BillingService, SubscriptionEnforcementService],
    })
], BillingModule);
export { BillingModule };
//# sourceMappingURL=billing.module.js.map