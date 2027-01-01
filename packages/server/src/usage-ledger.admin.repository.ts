import { Inject, Injectable } from '@nestjs/common';
import type { UsageRecordStepInput, UsageRecordStepResult } from '@raylinea/contracts/workflows';
import { type Db, usageEvent } from '@raylinea/db/studio';
import { isBilledMeter, usagePeriodKey } from '@raylinea/domain';
import { ADMIN_DB } from './db/admin.token';

/**
 * The usage ledger's one writer, across every company: what the `usageRecord` step calls for each
 * unit that `meterUsage` told. The row is written once; a repeat is a no-op on the table's own unique key.
 */
@Injectable()
export class UsageLedgerAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  /** `recorded` when this call wrote the row; not when the ledger already held it. */
  async record(event: UsageRecordStepInput, now: number): Promise<UsageRecordStepResult> {
    const written = await this.db
      .insert(usageEvent)
      .values({
        ...event,
        // A cost line never bills, whatever an event claims; the table's CHECK holds the same.
        billable: event.billable && isBilledMeter(event.meter),
        periodKey: usagePeriodKey(event.occurredAt),
        occurredAt: new Date(event.occurredAt),
        recordedAt: new Date(now),
      })
      .onConflictDoNothing({
        target: [
          usageEvent.tenantId,
          usageEvent.meter,
          usageEvent.idempotencyKey,
          usageEvent.periodKey,
        ],
      })
      .returning({ id: usageEvent.id });
    return { recorded: written.length === 1 };
  }
}
