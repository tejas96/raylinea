import { Inject, Injectable } from '@nestjs/common';
import type {
  StorageGaugePageResult,
  UsageRecordStepInput,
  UsageRecordStepResult,
} from '@raylinea/contracts/workflows';
import {
  type BilledLedgerMeter,
  type CostLine,
  isBilledMeter,
  type LedgerMeter,
  storageRefuses,
  usagePeriodKey,
} from '@raylinea/domain';
import { EntitlementBlockedException } from '@raylinea/server/errors/entitlement-blocked';
import { billingRefusal } from './billing-state.guard';
import { BillingStateRepository } from './billing-state.repository';
import { EntitlementService } from './entitlement.service';
import { UsageAdminRepository } from './usage.admin.repository';
import {
  type LedgerEventRow,
  type StorageGauge,
  UsageRepository,
  type UsageWindow,
} from './usage.repository';

/** Companies weighed per gauge step: one page stays well inside its step's timeout. */
const GAUGE_PAGE = 200;

/**
 * The usage ledger: the outbox step's write, the one rollup behind two typed doors, the
 * nightly storage gauge and the storage gate it feeds. What a meter IS and when storage refuses
 * are domain's (`commerce/usage.ts`); this reads, writes and asks.
 */
@Injectable()
export class UsageService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(UsageRepository) private readonly scoped: UsageRepository,
    @Inject(UsageAdminRepository) private readonly admin: UsageAdminRepository,
    @Inject(EntitlementService) private readonly entitlements: EntitlementService,
    @Inject(BillingStateRepository) private readonly states: BillingStateRepository,
  ) {}

  /** The `usageRecord` step: writes the row once; a repeat of the same event writes nothing. */
  async record(event: UsageRecordStepInput, now: number): Promise<UsageRecordStepResult> {
    const recorded = await this.admin.record({
      ...event,
      // A cost line never bills, whatever an event claims; the table's CHECK holds the same.
      billable: event.billable && isBilledMeter(event.meter),
      periodKey: usagePeriodKey(event.occurredAt),
      occurredAt: new Date(event.occurredAt),
      recordedAt: new Date(now),
    });
    return { recorded };
  }

  /**
   * What a company used of each billed meter in a window, counting billable units only — the one
   * figure the usage screen, the gates and the invoice read. A meter with no use is 0.
   */
  billedRollupOf(
    tenantId: string,
    meters: readonly BilledLedgerMeter[],
    window: UsageWindow,
  ): Promise<ReadonlyMap<BilledLedgerMeter, number>> {
    return this.sumsOf(tenantId, meters, window, 'billed');
  }

  /** What a company cost the platform on each cost line in a window — the quotas' read, never shown. */
  costRollupOf(
    tenantId: string,
    lines: readonly CostLine[],
    window: UsageWindow,
  ): Promise<ReadonlyMap<CostLine, number>> {
    return this.sumsOf(tenantId, lines, window, 'total');
  }

  /**
   * When a meter's total in the window first reached `units` ledger units — a full cap's
   * `fullSince` — or `null` while it has not.
   */
  fullSinceOf(
    tenantId: string,
    meter: LedgerMeter,
    window: UsageWindow,
    units: number,
  ): Promise<Date | null> {
    return this.scoped.crossedAt(tenantId, meter, window, units);
  }

  /** One page of a meter's ledger rows in the window, newest first. */
  eventsOf(
    tenantId: string,
    meter: LedgerMeter,
    window: UsageWindow,
    page: { readonly limit: number; readonly offset: number },
  ): Promise<{ rows: LedgerEventRow[]; totalCount: number }> {
    return this.scoped.eventsOf(tenantId, meter, window, page);
  }

  /** The company's active projects — what the active-projects limit counts. */
  activeProjects(tenantId: string): Promise<number> {
    return this.scoped.activeProjects(tenantId);
  }

  /** The proposals counted against the plan since `since` — the cycle's start. */
  proposalsCounted(tenantId: string, since: Date): Promise<number> {
    return this.scoped.proposalsCounted(tenantId, since);
  }

  /** The latest nightly weight of a company's files; `null` before its first night. */
  latestStorageGauge(tenantId: string): Promise<StorageGauge | null> {
    return this.scoped.latestGauge(tenantId);
  }

  /** One page of the nightly gauge, dated by the UTC night its run started in. */
  async weighStoragePage(
    after: string | null,
    runStartedAt: number,
  ): Promise<StorageGaugePageResult> {
    const ids = await this.admin.companyPage(after, GAUGE_PAGE);
    await this.weigh(ids, runStartedAt);
    return { weighed: ids.length, after: ids.length === GAUGE_PAGE ? (ids.at(-1) ?? null) : null };
  }

  /** Weighs the named companies for the UTC night `now` falls in. */
  weigh(ids: readonly string[], now: number): Promise<void> {
    const takenAt = new Date(now);
    return this.admin.weigh(ids, takenAt.toISOString().slice(0, 10), takenAt);
  }

  /**
   * The storage gate, at upload issuance only: refuses when the latest gauge
   * is past the ceiling plus a tenth. No gauge yet, no limit row, or a limit with no number
   * refuses nothing — a gate never invents a block.
   */
  async refuseUploadOverStorage(tenantId: string): Promise<void> {
    if (!(await this.isOverStorage(tenantId))) return;
    throw new EntitlementBlockedException({
      reason: 'cap',
      capability: 'new_file_upload',
      key: 'storage_gb',
      resetsAt: null,
    });
  }

  /**
   * Whether a new file would be taken now: both gates of an upload, asked by who would store one unasked. A
   * person who asked for none must not meet the refusal of it.
   */
  async takesUploads(tenantId: string, now: number): Promise<boolean> {
    const clock = await this.states.clockOf(tenantId);
    if (billingRefusal('new_file_upload', clock, now) !== null) return false;
    return !(await this.isOverStorage(tenantId));
  }

  private async isOverStorage(tenantId: string): Promise<boolean> {
    const gauge = await this.scoped.latestGauge(tenantId);
    if (gauge === null) return false;
    const limit = (await this.entitlements.limitsOf(tenantId))?.get('storage_gb')?.limit;
    return limit !== undefined && storageRefuses(gauge.gaugeBytes, limit);
  }

  private async sumsOf<M extends LedgerMeter>(
    tenantId: string,
    meters: readonly M[],
    window: UsageWindow,
    count: 'billed' | 'total',
  ): Promise<ReadonlyMap<M, number>> {
    const rows = await this.scoped.sumsOf(tenantId, meters, window);
    const byMeter = new Map<LedgerMeter, number>(rows.map((row) => [row.meter, row[count]]));
    return new Map(meters.map((meter) => [meter, byMeter.get(meter) ?? 0]));
  }
}
