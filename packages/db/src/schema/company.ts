import { isNotNull, sql } from 'drizzle-orm';
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { companyRowColumns } from './company-row';

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

/** A licence, a permit or an entry in a list. Its kinds are the market's (`pack.identity.registrations`). */
export const companyRegistration = pgTable(
  'company_registration',
  {
    ...companyRowColumns(),
    type: text('type').notNull(),
    number: text('number').notNull(),
    region: text('region'),
    issuer: text('issuer'),
    validUntil: date('valid_until', { mode: 'string' }),
    /** The last day that the company was told of: a renewed one has another and is told of again. */
    remindedFor: date('reminded_for', { mode: 'string' }),
    version: integer('version').notNull(),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
  },
  (table) => [
    index('company_registration_tenant_idx').on(table.tenantId, table.type, table.id),
    index('company_registration_ends_idx').on(table.validUntil).where(isNotNull(table.validUntil)),
  ],
);

/** A bank account of the company, by the market's form (`pack.payments.accountFields`). */
export const companyAccount = pgTable(
  'company_account',
  {
    ...companyRowColumns(),
    fields: jsonb('fields').$type<Readonly<Record<string, string>>>().notNull(),
    isOnInvoices: boolean('is_on_invoices').notNull(),
    version: integer('version').notNull(),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
    archivedAt: at('archived_at'),
  },
  (table) => [
    index('company_account_tenant_idx').on(table.tenantId, table.id),
    uniqueIndex('company_account_on_invoices_key')
      .on(table.tenantId)
      .where(sql`${table.isOnInvoices}`),
  ],
);
