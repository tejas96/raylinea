import {
  type DbTransaction,
  dealSegment,
  leadLifecycleState,
  leadStage,
  roofType,
  supplyPhase,
  uiLanguage,
} from '@raylinea/db/studio';
import type { LeadScope } from '@raylinea/domain';
import {
  type AnyColumn,
  and,
  eq,
  getViewName,
  getViewSelectedFields,
  type SQL,
  type SQLWrapper,
  Subquery,
  sql,
} from 'drizzle-orm';
import { bigint, boolean, numeric, pgView, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/*
 * The deal as the studio side reads it: one row of fixed columns, whoever keeps it. A query joins
 * `dealRows()` and names the columns of `deal`; the host says what each column is, so no query here
 * names a table of the host. Postgres folds the set into the query that joins it.
 */

const coordinate = (name: string) => numeric(name, { precision: 9, scale: 6, mode: 'number' });

/** A deal: who it is for, whose it is, where it stands and its site. */
export const deal = pgView('deal', {
  id: uuid('id').notNull(),
  tenantId: uuid('tenant_id').notNull(),
  customerId: uuid('customer_id').notNull(),
  /** `null` while nobody holds it. */
  ownerUserId: uuid('owner_user_id'),
  /** `null` where a product sent it. */
  createdBy: uuid('created_by'),
  stage: leadStage('stage').notNull(),
  state: leadLifecycleState('state'),
  /** When it was won; `null` until then. */
  wonAt: timestamp('won_at', { withTimezone: true, mode: 'date' }),
  customerName: text('customer_name'),
  /** `null` only where a product sent none: a design needs it not, a proposal does. */
  customerPhoneE164: text('customer_phone_e164'),
  city: text('city'),
  preferredLanguage: uiLanguage('preferred_language'),
  /** False when the customer is do-not-call or a wrong number: no dial offer anywhere. */
  canDial: boolean('can_dial').notNull(),
  segment: dealSegment('segment'),
  roofType: roofType('roof_type'),
  monthlyBillMinor: bigint('monthly_bill_minor', { mode: 'number' }),
  siteName: text('site_name'),
  siteAddress: text('site_address'),
  siteArea: text('site_area'),
  siteDistrict: text('site_district'),
  siteLatitude: coordinate('site_latitude'),
  siteLongitude: coordinate('site_longitude'),
  /** Where the host says the site is since a roof was drawn; a person moves the drawing there, or not. */
  movedLatitude: coordinate('moved_latitude'),
  movedLongitude: coordinate('moved_longitude'),
  siteUtility: text('site_utility'),
  /** What the power company knows the site by, where the host was told. */
  consumerNumber: text('consumer_number'),
  applicationNumber: text('application_number'),
  supplyPhase: supplyPhase('supply_phase'),
  sanctionedLoadKw: numeric('sanctioned_load_kw', { precision: 8, scale: 2, mode: 'number' }),
}).existing();

/** A person a customer named beside themselves: who a link can be made for. */
export const dealContact = pgView('deal_contact', {
  id: uuid('id').notNull(),
  tenantId: uuid('tenant_id').notNull(),
  customerId: uuid('customer_id').notNull(),
  name: text('name').notNull(),
  /** Their old links keep the name; no new one is offered for them. */
  removedAt: timestamp('removed_at', { withTimezone: true, mode: 'date' }),
}).existing();

/** The join of `dealRows()` to a row that hangs on a deal. */
export const itsDeal = (row: { readonly dealId: AnyColumn; readonly tenantId: AnyColumn }) =>
  and(eq(deal.id, row.dealId), eq(deal.tenantId, row.tenantId));

type Rows = typeof deal | typeof dealContact;

/** Where the host keeps such rows: what each column is, and the tables they come from. */
export interface RowSource<View extends Rows> {
  readonly columns: Readonly<Record<keyof View['_']['selectedFields'], SQLWrapper>>;
  readonly from: SQL;
}

/** The host's rows as a set that a query joins under the view's own name. */
export function rowsFrom<View extends Rows>(view: View, source: RowSource<View>): View {
  const fields = getViewSelectedFields(view) as Record<string, { readonly name: string }>;
  const columns: Readonly<Record<string, SQLWrapper>> = source.columns;
  const selected = Object.entries(fields).map(([key, { name }]) => {
    const column = columns[key];
    if (column === undefined) throw new Error(`the host gives no ${key} of ${getViewName(view)}`);
    return sql`${column} as ${sql.identifier(name)}`;
  });
  const set = sql`select ${sql.join(selected, sql`, `)} from ${source.from}`;
  // A subquery reads its columns as the view does: same name, same decoders.
  return new Subquery(set, {}, getViewName(view)) as unknown as View;
}

/** The caller's own transaction. */
export type Tx = DbTransaction;

/** The host's side of the queries: its deals, its contacts, and who reaches a deal. */
export interface DealTables {
  readonly deals: RowSource<typeof deal>;
  readonly contacts: RowSource<typeof dealContact>;
  /** Over the columns of `deal`: whether this person's reach holds it. */
  reach(scope: LeadScope, actorId: string): SQL;
}
