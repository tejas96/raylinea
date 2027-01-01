import { Global, Module, type Provider } from '@nestjs/common';
import { PLAN_LIMITS, type PlanLimits } from '@raylinea/server/plan-limits';
import { BillingModule } from './billing.module';
import { BillingUsageService } from './billing-usage.service';
import { UsageService } from './usage.service';

/** Billing's answers to what files and proposals ask of a company's plan. */
const planLimitsProvider: Provider = {
  provide: PLAN_LIMITS,
  useFactory: (usage: UsageService, cycle: BillingUsageService): PlanLimits => ({
    takesUploads: (tenantId, now) => usage.takesUploads(tenantId, now),
    refuseUploadOverStorage: (tenantId) => usage.refuseUploadOverStorage(tenantId),
    proposalAllowance: (tenantId, now) => cycle.proposalAllowance(tenantId, now),
  }),
  inject: [UsageService, BillingUsageService],
};

@Global()
@Module({
  imports: [BillingModule],
  providers: [planLimitsProvider],
  exports: [PLAN_LIMITS],
})
export class PlanLimitsModule {}
