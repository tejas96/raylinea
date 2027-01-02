import type { DateForm, MeasurementSystem, RolePreset } from '@raylinea/domain';
import { isNotNull, sql } from 'drizzle-orm';
import {
  boolean,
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
import { tenant } from './tenant';

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

/** What a company says of itself. `tenant` holds only what never changes by hand. */
export const companyProfile = pgTable(
  'company_profile',
  {
    tenantId: uuid('tenant_id')
      .primaryKey()
      .references(() => tenant.id),
    brandName: text('brand_name').notNull(),
    legalName: text('legal_name'),
    about: text('about'),
    colour: text('colour'),
    logoFileId: uuid('logo_file_id'),
    /** The parts of the market's address form, by their names. */
    address: jsonb('address').$type<Readonly<Record<string, string>>>().notNull(),
    /** Registration type of the market's pack to its value. */
    taxRegistrations: jsonb('tax_registrations')
      .$type<Readonly<Record<string, string>>>()
      .notNull(),
    /** Number type of the market's `identity` to its value. */
    companyNumbers: jsonb('company_numbers')
      .$type<Readonly<Record<string, string>>>()
      .notNull()
      .default({}),
    /** The company said that it has none, so nobody asks again. */
    hasNoTaxNumber: boolean('has_no_tax_number').notNull().default(false),
    /** Doubts about its numbers that somebody answered with a clear yes (`NumberDoubt.key`). */
    answeredDoubts: text('answered_doubts').array().notNull().default([]),
    phoneE164: text('phone_e164'),
    email: text('email'),
    website: text('website'),
    timeZone: text('time_zone').notNull(),
    measurementSystem: text('measurement_system').$type<MeasurementSystem>().notNull(),
    deviceLimit: integer('device_limit'),
    logDays: integer('log_days').notNull(),
    /** `null` while the market's own money year counts. */
    moneyYearStartMonth: integer('money_year_start_month'),
    /** With the next two: what a company under the general pack said itself. `null` is not known. */
    taxName: text('tax_name'),
    /** In basis points. */
    taxRate: integer('tax_rate'),
    dateForm: text('date_form').$type<DateForm>(),
    deleteAfter: at('delete_after'),
    version: integer('version').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
  },
  (table) => [
    index('company_profile_delete_after_idx')
      .on(table.deleteAfter)
      .where(isNotNull(table.deleteAfter)),
  ],
);

export const role = pgTable(
  'role',
  {
    ...companyRowColumns(),
    /** The ready role it is, or was copied from. */
    preset: text('preset').$type<RolePreset>().notNull(),
    isReady: boolean('is_ready').notNull(),
    /** `null` on a ready role shows that role's own name in the reader's language. */
    name: text('name'),
    rights: text('rights').array().notNull(),
    hiddenPages: text('hidden_pages').array().notNull(),
    /** What the role is for, in the company's own words. */
    note: text('note'),
    /** The roles whose people it may give work to; none named means everybody. */
    givesTo: uuid('gives_to').array(),
    version: integer('version').notNull(),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
  },
  (table) => [
    uniqueIndex('role_tenant_name_key').on(table.tenantId, sql`lower(${table.name})`),
    uniqueIndex('role_tenant_ready_key')
      .on(table.tenantId, table.preset)
      .where(sql`${table.isReady}`),
  ],
);

/**
 * A person in a company. Later tables link to this row, never to `person`: a company's own session
 * cannot read a login. Name, email and phone follow the login; the photo is this company's file.
 */
export const membership = pgTable(
  'membership',
  {
    ...companyRowColumns(),
    /** The login's id; `person` cannot be read from a company's session. */
    personId: uuid('person_id').notNull(),
    roleId: uuid('role_id').notNull(),
    isOwner: boolean('is_owner').notNull(),
    name: text('name').notNull(),
    email: text('email'),
    phoneE164: text('phone_e164'),
    photoFileId: uuid('photo_file_id'),
    mutedNotices: text('muted_notices').array().notNull(),
    /** The kinds of notice that also come by the browser, and by mail. */
    browserNotices: text('browser_notices').array().notNull().default([]),
    mailNotices: text('mail_notices').array().notNull().default([]),
    /** What the person wants to see no more: the first days, the tour. */
    putAway: text('put_away').array().notNull().default([]),
    joinedAt: at('joined_at').notNull(),
    lastSeenAt: at('last_seen_at'),
    offAt: at('off_at'),
    /**
     * Set while the place waits: another company helped with a new password, and somebody here has still
     * to let the person in. They stay in the team, and their work stays with them.
     */
    closedAt: at('closed_at'),
    version: integer('version').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
  },
  (table) => [
    uniqueIndex('membership_tenant_person_key').on(table.tenantId, table.personId),
    uniqueIndex('membership_one_owner_key').on(table.tenantId).where(sql`${table.isOwner}`),
    index('membership_tenant_role_idx').on(table.tenantId, table.roleId),
    index('membership_person_idx').on(table.personId),
  ],
);

export const invitation = pgTable(
  'invitation',
  {
    ...companyRowColumns(),
    name: text('name').notNull(),
    email: text('email'),
    phoneE164: text('phone_e164'),
    roleId: uuid('role_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    invitedBy: uuid('invited_by').notNull(),
    createdAt: at('created_at').notNull(),
    renewedAt: at('renewed_at').notNull(),
    expiresAt: at('expires_at').notNull(),
    acceptedAt: at('accepted_at'),
    acceptedBy: uuid('accepted_by'),
    revokedAt: at('revoked_at'),
    expiryToldAt: at('expiry_told_at'),
  },
  (table) => {
    const isOpen = sql`${table.acceptedAt} is null and ${table.revokedAt} is null`;
    return [
      uniqueIndex('invitation_token_hash_key').on(table.tokenHash),
      uniqueIndex('invitation_tenant_email_open_key').on(table.tenantId, table.email).where(isOpen),
      uniqueIndex('invitation_tenant_phone_open_key')
        .on(table.tenantId, table.phoneE164)
        .where(isOpen),
      index('invitation_open_expires_idx')
        .on(table.expiresAt)
        .where(sql`${isOpen} and ${table.expiryToldAt} is null`),
    ];
  },
);
