import { index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { tenant } from './tenant';

/**
 * What the studio works for: one site of one customer, in the product that holds it. It carries no
 * fact of its own; who the customer is and where the site stands is the host's, asked through the
 * deal door (`packages/studio-server/src/deal`). Here the host is the CRM: it writes a deal with each
 * lead, under the lead's id.
 *
 * Tenant-scoped, all four always: SELECT and INSERT for `app_user`; nothing changes or removes one.
 */
export const deal = pgTable(
  'deal',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenant.id),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull(),
  },
  (table) => [index('deal_tenant_idx').on(table.tenantId, table.id)],
);
