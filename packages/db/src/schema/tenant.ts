import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { marketPack } from './market';

/**
 * One company's isolated workspace: what every row of a company hangs from by its `tenant_id`. One
 * market and one currency, fixed from its first numbered paper on; every other market fact is read from the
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
  /** ISO 4217: the pack's `formats.currency`, or the one that a company under the general pack chose. */
  currencyCode: text('currency_code').notNull(),
  /** The country of a company under the general pack; `null` where the market is the country. */
  countryCode: text('country_code'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull(),
});
