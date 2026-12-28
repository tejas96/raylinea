import { sql } from 'drizzle-orm';
import { check, jsonb, pgTable, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { userAccount } from './identity';
import { tenant } from './tenant';

/**
 * The losses of a year that a company gives every new design, in percent by name: `losses` of domain's
 * `EnergyHand`. One
 * row per tenant, absent until first saved, and `{}` once taken back: the market's start values stand then. A
 * design that is drawn in keeps its own.
 *
 * Tenant-scoped, all four: SELECT, INSERT and UPDATE for `app_user`.
 */
export const energyStart = pgTable(
  'energy_start',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenant.id),
    losses: jsonb('losses').$type<Readonly<Record<string, number>>>().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull(),
    updatedBy: uuid('updated_by')
      .notNull()
      .references(() => userAccount.id),
  },
  (table) => [
    uniqueIndex('energy_start_tenant_key').on(table.tenantId),
    check('energy_start_losses_is_object', sql`jsonb_typeof(${table.losses}) = 'object'`),
  ],
);
