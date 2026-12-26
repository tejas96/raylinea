import { sql } from 'drizzle-orm';
import {
  check,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { design } from './design';
import { userAccount } from './identity';
import { tenant } from './tenant';

const id = () =>
  uuid('id')
    .primaryKey()
    .$defaultFn(() => uuidv7());
const tenantId = () =>
  uuid('tenant_id')
    .notNull()
    .references(() => tenant.id);
const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const person = (name: string) => uuid(name).references(() => userAccount.id);

/** Who changed the row last, and when. */
const changed = () => ({
  updatedAt: instant('updated_at').notNull(),
  updatedBy: person('updated_by').notNull(),
});

/** What is said of a thing: `null` for what nobody said. The amount is before tax, in the company's one currency. */
const terms = () => ({
  /** Domain's `boughtKeyOf`: what the thing is, by every fact that gives it another price. */
  thing: text('thing').notNull(),
  amount: numeric('amount', { precision: 14, scale: 3 }),
  taxPct: numeric('tax_pct', { precision: 5, scale: 2 }),
  supplier: text('supplier'),
});

/**
 * What the company saved of a thing it buys, for every design that has no rate of its own. The rate of a kilo
 * of steel is the price book's and that of a catalog item is the catalog's: their rows here hold the tax and
 * the supplier, and the rate of an item its catalog no longer has.
 *
 * Tenant-scoped, all four: SELECT, INSERT and UPDATE for `app_user`. No DELETE: a rate is replaced.
 */
export const bomRate = pgTable(
  'bom_rate',
  { id: id(), tenantId: tenantId(), ...terms(), ...changed() },
  (table) => [
    uniqueIndex('bom_rate_tenant_thing_key').on(table.tenantId, table.thing),
    check('bom_rate_amount_not_negative', sql`${table.amount} >= 0`),
    check('bom_rate_tax_is_a_share', sql`${table.taxPct} between 0 and 100`),
  ],
);

/**
 * What a person typed of a thing for one design alone. It is never in the design document, which every reader
 * of the design may open: a rate is money.
 *
 * Tenant-scoped, all four: SELECT, INSERT and UPDATE for `app_user`. No DELETE: a rate taken back is `null`.
 */
export const designBomRate = pgTable(
  'design_bom_rate',
  {
    id: id(),
    tenantId: tenantId(),
    designId: uuid('design_id')
      .notNull()
      .references(() => design.id),
    ...terms(),
    ...changed(),
  },
  (table) => [
    uniqueIndex('design_bom_rate_tenant_design_thing_key').on(
      table.tenantId,
      table.designId,
      table.thing,
    ),
    check('design_bom_rate_amount_not_negative', sql`${table.amount} >= 0`),
    check('design_bom_rate_tax_is_a_share', sql`${table.taxPct} between 0 and 100`),
  ],
);

/** An item's envelope: the whole is parsed by the studio's contract (`bomOwnItemSchema`), never here. */
export interface BomItemEnvelope {
  readonly group: string;
  readonly unit: string;
}

/**
 * An item the company gives every new design. A design that is drawn in keeps its own copy, so a change or a
 * delete here moves nothing in it. No money: its rate is in `bom_rate`.
 *
 * Tenant-scoped, all four: SELECT, INSERT, UPDATE and DELETE for `app_user`; a deleted item is on the
 * company's audit log.
 */
export const bomItem = pgTable(
  'bom_item',
  {
    id: id(),
    tenantId: tenantId(),
    /** Domain's `ownItemKeyOf`: one item of a name and a unit. */
    thing: text('thing').notNull(),
    item: jsonb('item').$type<BomItemEnvelope>().notNull(),
    ...changed(),
  },
  (table) => [
    uniqueIndex('bom_item_tenant_thing_key').on(table.tenantId, table.thing),
    check('bom_item_item_is_object', sql`jsonb_typeof(${table.item}) = 'object'`),
  ],
);
