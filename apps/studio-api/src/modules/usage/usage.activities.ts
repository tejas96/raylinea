import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { type UsageRecordActivities, usageRecordWorkflow } from '@raylinea/contracts/workflows';
import { TemporalActivityHost } from '@raylinea/server/temporal/temporal.activity-host';
import { UsageLedgerAdminRepository } from '@raylinea/server/usage-ledger.admin.repository';

/** The ledger's one step, which the studio's worker calls for each event that counts as use. */
@Injectable()
export class UsageActivityRegistration implements OnModuleInit {
  constructor(
    @Inject(TemporalActivityHost) private readonly host: TemporalActivityHost,
    @Inject(UsageLedgerAdminRepository) private readonly ledger: UsageLedgerAdminRepository,
  ) {}

  onModuleInit(): void {
    const steps: UsageRecordActivities = {
      recordUsageEvent: (event) => this.ledger.record(event, Date.now()),
    };
    this.host.register({ taskQueue: usageRecordWorkflow.taskQueue, activities: steps });
  }
}
