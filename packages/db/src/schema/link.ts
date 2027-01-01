import {
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { companyRowColumns } from './company-row';
import { tenant } from './tenant';

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

/** The last number given, for each kind of paper and each period that counts from one again. */
export const numberSeries = pgTable(
  'number_series',
  {
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenant.id),
    kind: text('kind').notNull(),
    period: text('period').notNull(),
    lastNumber: integer('last_number').notNull(),
  },
  (table) => [primaryKey({ columns: [table.tenantId, table.kind, table.period] })],
);

/** A secret address for a customer; only its hash is stored. */
export const shareLink = pgTable(
  'share_link',
  {
    ...companyRowColumns(),
    kind: text('kind').notNull(),
    tokenHash: text('token_hash').notNull(),
    subjectKind: text('subject_kind').notNull(),
    subjectId: uuid('subject_id').notNull(),
    customerId: uuid('customer_id'),
    createdBy: uuid('created_by'),
    createdAt: at('created_at').notNull(),
    expiresAt: at('expires_at'),
    revokedAt: at('revoked_at'),
    openedAt: at('opened_at'),
  },
  (table) => [
    uniqueIndex('share_link_token_hash_key').on(table.tokenHash),
    index('share_link_tenant_subject_idx').on(table.tenantId, table.subjectKind, table.subjectId),
  ],
);
