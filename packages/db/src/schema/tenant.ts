import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { marketPack } from './market';

/**
 * One company's isolated workspace: what every row of a company hangs from by its `tenant_id`. One
 * market and one currency, fixed when the company is made; every other market fact is read from the
 * versioned pack, never stored here. ARMED, not tenant-scoped: it carries no `tenant_id`, and a
 * session reads its own row through the SELECT policy on `id`. INSERT is never granted to
 * `app_user`: a sign-up has no company yet, so it runs on the admin path. A column a later module
 * needs arrives with that module's migration.
 */
export const tenant = pgTable('tenant', {
  id: uuid('id')
    .primaryKey()
    .$defaultFn(() => uuidv7()),
  marketCode: text('market_code')
    .notNull()
    .references(() => marketPack.marketCode),
  /** ISO 4217, server-assigned from the pack's `formats.currency` at creation. */
  currencyCode: text('currency_code').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull(),
});
