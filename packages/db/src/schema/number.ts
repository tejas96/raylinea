import type { NumberKind, NumberRestart } from '@raylinea/domain';
import { integer, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { tenant } from './tenant';

/** How far each kind of paper has counted, in each period that counts from one again. */
export const numberSeries = pgTable(
  'number_series',
  {
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenant.id),
    kind: text('kind').notNull(),
    period: text('period').notNull(),
    /** The next paper gets one more. A company can move it up, and down again to `givenNumber`. */
    lastNumber: integer('last_number').notNull(),
    /** The highest number that a paper really has; 0 for none. */
    givenNumber: integer('given_number').notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.tenantId, table.kind, table.period] })],
);

/** How a company writes the numbers of one kind of paper. Without a row the product's start format counts. */
export const numberFormat = pgTable(
  'number_format',
  {
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenant.id),
    kind: text('kind').$type<NumberKind>().notNull(),
    pattern: text('pattern').notNull(),
    digits: integer('digits').notNull(),
    restarts: text('restarts').$type<NumberRestart>().notNull(),
    version: integer('version').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull(),
    updatedBy: uuid('updated_by'),
  },
  (table) => [primaryKey({ columns: [table.tenantId, table.kind] })],
);
