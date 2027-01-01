import type { LeadSummary } from '@raylinea/contracts';
import { memberRefOf, monthlyBillOf, type TenantMoney } from '@raylinea/server/wire-parts';

/** One row of `leadSummaryColumns` (`crm.lead-columns.repository.ts`). */
export interface LeadSummaryRow {
  readonly id: string;
  readonly customerId: string;
  readonly name: string | null;
  readonly phoneE164: string;
  readonly city: string | null;
  readonly segment: LeadSummary['segment'];
  readonly source: LeadSummary['source'];
  readonly stage: LeadSummary['stage'];
  readonly state: LeadSummary['state'];
  readonly ownerId: string | null;
  readonly ownerName: string | null;
  readonly monthlyBillMinor: number | null;
  readonly createdAt: Date;
  readonly lastActivityAt: Date;
}

/** A lead as the list, the inbox and the detail's header show it. Value is a named gap (decision 14). */
export function leadSummaryOf(row: LeadSummaryRow, money: TenantMoney): LeadSummary {
  return {
    id: row.id,
    customerId: row.customerId,
    name: row.name,
    phoneE164: row.phoneE164,
    city: row.city,
    segment: row.segment,
    source: row.source,
    stage: row.stage,
    state: row.state,
    owner: memberRefOf(row.ownerId, row.ownerName),
    monthlyBill: monthlyBillOf(row.monthlyBillMinor, money),
    value: null,
    createdAt: row.createdAt.toISOString(),
    lastActivityAt: row.lastActivityAt.toISOString(),
  };
}
