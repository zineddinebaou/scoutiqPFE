import { Global, Module } from '@nestjs/common';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { AuthModule } from '../auth/auth.module.js';
import { BillingController } from './billing.controller.js';
import { BillingService } from './billing.service.js';
import { SubscriptionEnforcementService } from './subscription-enforcement.service.js';

/**
 * Commercial Plans, Subscriptions & Entitlement Enforcement module.
 * Exported globally so domain modules enforce subscription quotas independently from RBAC.
 */
@Global()
@Module({
  imports: [AuthModule],
  controllers: [BillingController],
  providers: [BillingService, SubscriptionEnforcementService, RolesGuard],
  exports: [BillingService, SubscriptionEnforcementService],
})
export class BillingModule {}
