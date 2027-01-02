import type { CustomerType, GeoPoint, PinKind, RoofType, UseKind } from '@raylinea/domain';
import { isNotNull, sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  doublePrecision,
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

/** A person or a firm that wants the sun on its roof. */
export const customer = pgTable(
  'customer',
  {
    ...companyRowColumns(),
    /** Empty once the person's data was cleared: the row stays for the sums. */
    name: text('name').notNull(),
    type: text('type').$type<CustomerType>(),
    phone: text('phone'),
    phone2: text('phone2'),
    email: text('email'),
    language: text('language'),
    /** The name as each paper writes it, by the kind of the paper. */
    paperNames: jsonb('paper_names').$type<Readonly<Record<string, string>>>().notNull(),
    isAccountLinked: boolean('is_account_linked'),
    /** When and how the person was told about their data. */
    informedAt: at('informed_at'),
    informedWay: text('informed_way'),
    clearedAt: at('cleared_at'),
    version: integer('version').notNull(),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
    archivedAt: at('archived_at'),
  },
  (table) => [
    index('customer_tenant_name_idx').on(table.tenantId, table.name, table.id),
    index('customer_tenant_phone_idx')
      .on(table.tenantId, table.phone)
      .where(isNotNull(table.phone)),
    index('customer_tenant_phone2_idx')
      .on(table.tenantId, table.phone2)
      .where(isNotNull(table.phone2)),
    index('customer_tenant_email_idx')
      .on(table.tenantId, table.email)
      .where(isNotNull(table.email)),
  ],
);

/** Somebody else to talk to: the son who decides, the chair of the society. */
export const customerContact = pgTable(
  'customer_contact',
  {
    ...companyRowColumns(),
    customerId: uuid('customer_id').notNull(),
    name: text('name').notNull(),
    role: text('role'),
    phone: text('phone'),
    email: text('email'),
    version: integer('version').notNull(),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
  },
  (table) => [
    index('customer_contact_tenant_customer_idx').on(
      table.tenantId,
      table.customerId,
      table.createdAt,
    ),
    index('customer_contact_tenant_phone_idx')
      .on(table.tenantId, table.phone)
      .where(isNotNull(table.phone)),
  ],
);

/** A house or a ground where a plant may stand. */
export const site = pgTable(
  'site',
  {
    ...companyRowColumns(),
    customerId: uuid('customer_id').notNull(),
    /** The parts of the market's address form, by their names. */
    address: jsonb('address').$type<Readonly<Record<string, string>>>().notNull(),
    /** Two rows with one key are one house (`addressKeyOf`). */
    addressKey: text('address_key'),
    latitude: doublePrecision('latitude').$type<GeoPoint['latitude']>(),
    longitude: doublePrecision('longitude').$type<GeoPoint['longitude']>(),
    pinKind: text('pin_kind').$type<PinKind>(),
    roofType: text('roof_type').$type<RoofType>(),
    version: integer('version').notNull(),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
    archivedAt: at('archived_at'),
  },
  (table) => [
    index('site_tenant_customer_idx').on(table.tenantId, table.customerId, table.createdAt),
    index('site_tenant_address_key_idx')
      .on(table.tenantId, table.addressKey)
      .where(isNotNull(table.addressKey)),
  ],
);

/** A meter of a house and what it counts. One of a house is the main one. */
export const connection = pgTable(
  'connection',
  {
    ...companyRowColumns(),
    siteId: uuid('site_id').notNull(),
    isMain: boolean('is_main').notNull(),
    gridCompany: text('grid_company'),
    accountNumber: text('account_number'),
    meterNumber: text('meter_number'),
    tariff: text('tariff'),
    phases: integer('phases'),
    loadKw: doublePrecision('load_kw'),
    /** Which of the next two counts; both are kept. */
    useKind: text('use_kind').$type<UseKind>().notNull(),
    useAmount: doublePrecision('use_amount'),
    useMonths: jsonb('use_months').$type<readonly (number | null)[]>(),
    /** What the usual bill asks for, in the currency's minor unit. */
    billAmount: bigint('bill_amount', { mode: 'number' }),
    version: integer('version').notNull(),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
  },
  (table) => [
    index('connection_tenant_site_idx').on(table.tenantId, table.siteId, table.createdAt),
    index('connection_tenant_account_idx')
      .on(table.tenantId, table.accountNumber)
      .where(isNotNull(table.accountNumber)),
    uniqueIndex('connection_main_key').on(table.tenantId, table.siteId).where(sql`${table.isMain}`),
  ],
);
