import { Global, Module, type Provider } from '@nestjs/common';
import { PLAN_LIMITS, type PlanLimits } from '@raylinea/server/plan-limits';
import { UsageLedgerAdminRepository } from '@raylinea/server/usage-ledger.admin.repository';
import { UsageActivityRegistration } from './usage.activities';

/** The studio sells no plan: the product that connects holds its own companies to what they bought. */
const noLimits: Provider = {
  provide: PLAN_LIMITS,
  useValue: {
    takesUploads: async () => true,
    refuseUploadOverStorage: async () => {},
    proposalAllowance: async (_tenantId, now) => ({
      limit: null,
      from: new Date(now),
      resetsAt: new Date(now),
    }),
  } satisfies PlanLimits,
};

/** What a company uses is counted (`usage_event`), and nothing is refused for it. */
@Global()
@Module({
  providers: [noLimits, UsageLedgerAdminRepository, UsageActivityRegistration],
  exports: [PLAN_LIMITS],
})
export class UsageModule {}
