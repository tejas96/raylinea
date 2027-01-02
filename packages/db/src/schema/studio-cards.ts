import { DEAL_CARD_STATES, STUDIO_ACCESS } from '@raylinea/domain';
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { deal } from './deal';
import { userAccount } from './identity';
import { dealSegment, roofType, supplyPhase } from './lead';
import { proposalVersion } from './proposal';
import { tenant, uiLanguage } from './tenant';

/*
 * What a product tells the studio about its companies, people and customers. Only the studio's own
 * database has these tables; in the product's database the CRM's rows answer the same questions.
 *
 * Each card keeps `last_card`, the card as it came. The next one is compared with it, and only a field
 * that differs is taken over: a value a person changed in the studio survives a card that repeats the
 * old one. `card_number` is the product's own count; a card with a lower number is late and ignored.
 */

export const dealCardState = pgEnum('deal_card_state', DEAL_CARD_STATES);
export const studioAccess = pgEnum('studio_access', STUDIO_ACCESS);

const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const id = () =>
  uuid('id')
    .primaryKey()
    .$defaultFn(() => uuidv7());
const tenantId = () =>
  uuid('tenant_id')
    .notNull()
    .references(() => tenant.id);
const lastCard = () => jsonb('last_card').$type<Readonly<Record<string, unknown>>>().notNull();
const cardNumber = () => bigint('card_number', { mode: 'number' }).notNull();

/**
 * A product that connects to the studio. Global and UNREACHABLE: it is read before any company is
 * known, on the admin path alone.
 */
export const product = pgTable('product', {
  id: id(),
  name: text('name').notNull().unique(),
  /** The web addresses that may show the studio inside them. */
  origins: text('origins').array().notNull().default([]),
  createdAt: instant('created_at').notNull(),
});

/** A product's secret key, of which only the hash is kept. Global and UNREACHABLE, as `product`. */
export const productKey = pgTable(
  'product_key',
  {
    id: id(),
    productId: uuid('product_id')
      .notNull()
      .references(() => product.id),
    keyHash: text('key_hash').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('product_key_hash_key').on(table.keyHash),
    index('product_key_product_idx').on(table.productId),
  ],
);

/**
 * Which company of which product a tenant is. Its facts live on `tenant`, the profile and the tax
 * registrations, where every paper reads them.
 *
 * Tenant-scoped, all four always. SELECT alone for `app_user`: a card arrives before its company is
 * known, so the admin path writes it.
 */
export const companyCard = pgTable(
  'company_card',
  {
    tenantId: uuid('tenant_id')
      .primaryKey()
      .references(() => tenant.id),
    productId: uuid('product_id')
      .notNull()
      .references(() => product.id),
    /** The product's own id of the company. */
    externalRef: text('external_ref').notNull(),
    cardNumber: cardNumber(),
    lastCard: lastCard(),
    /** The product's count of its other record, the proposal defaults; 0: none was taken yet. */
    defaultsNumber: bigint('defaults_number', { mode: 'number' }).notNull().default(0),
    /** The company has not paid the product: it reads and downloads, and changes nothing. */
    paused: boolean('paused').notNull().default(false),
    receivedAt: instant('received_at').notNull(),
  },
  (table) => [
    uniqueIndex('company_card_product_ref_key').on(table.productId, table.externalRef),
    check('company_card_number_not_negative', sql`${table.cardNumber} >= 0`),
    check('company_card_defaults_number_not_negative', sql`${table.defaultsNumber} >= 0`),
  ],
);

/**
 * Which person of the product a member is. People come inside the company card, so its number is
 * theirs too.
 *
 * Tenant-scoped, all four always. SELECT alone for `app_user`, as `company_card`.
 */
export const personCard = pgTable(
  'person_card',
  {
    tenantId: tenantId(),
    userAccountId: uuid('user_account_id')
      .notNull()
      .references(() => userAccount.id),
    /** The product's own id of the person. */
    externalRef: text('external_ref').notNull(),
    /** All that the person may do here: no role of the product reaches the studio. */
    access: studioAccess('access').notNull(),
    /** False: only the deals whose card names them (`deal_card`). */
    seesAll: boolean('sees_all').notNull(),
    lastCard: lastCard(),
  },
  (table) => [
    primaryKey({ columns: [table.tenantId, table.userAccountId] }),
    uniqueIndex('person_card_tenant_ref_key').on(table.tenantId, table.externalRef),
  ],
);

/**
 * The customer and the site of a deal, as the product told them and as a person in the studio left
 * them: what the deal door reads in place of the CRM's lead and customer. The site's columns and their
 * rules are those of `lead`.
 *
 * Tenant-scoped, all four always. SELECT, INSERT and UPDATE for `app_user`.
 */
export const dealCard = pgTable(
  'deal_card',
  {
    dealId: uuid('deal_id')
      .primaryKey()
      .references(() => deal.id),
    tenantId: tenantId(),
    /** The product's own id of the deal. */
    externalRef: text('external_ref').notNull(),
    cardNumber: cardNumber(),
    lastCard: lastCard(),
    receivedAt: instant('received_at').notNull(),
    state: dealCardState('state').notNull(),
    wonAt: instant('won_at'),
    /** The version the product won with: the one the customer's page shows from then on. */
    wonProposalVersionId: uuid('won_proposal_version_id').references(() => proposalVersion.id),
    ownerUserId: uuid('owner_user_id').references(() => userAccount.id),
    /** Who else may see it, beside its owner and those who see all. */
    seenBy: uuid('seen_by').array().notNull().default([]),
    /** One customer with two sites has two deals: both carry this id. */
    customerId: uuid('customer_id').notNull(),
    /** The product's own id of the customer; without one the deal stands alone. */
    customerRef: text('customer_ref'),
    customerName: text('customer_name').notNull(),
    customerPhoneE164: text('customer_phone_e164'),
    city: text('city'),
    preferredLanguage: uiLanguage('preferred_language'),
    doNotCall: boolean('do_not_call').notNull().default(false),
    segment: dealSegment('segment'),
    roofType: roofType('roof_type'),
    monthlyBillMinor: bigint('monthly_bill_minor', { mode: 'number' }),
    /** What the power company knows the site by: the cover of its set of drawings. */
    consumerNumber: text('consumer_number'),
    applicationNumber: text('application_number'),
    siteName: text('site_name'),
    siteAddress: text('site_address'),
    siteArea: text('site_area'),
    siteDistrict: text('site_district'),
    siteLatitude: numeric('site_latitude', { precision: 9, scale: 6, mode: 'number' }),
    siteLongitude: numeric('site_longitude', { precision: 9, scale: 6, mode: 'number' }),
    /**
     * Where the product says the site is since a roof was drawn. The drawing and its pin stay until a
     * person in the studio moves them there, or keeps them where they are.
     */
    movedLatitude: numeric('moved_latitude', { precision: 9, scale: 6, mode: 'number' }),
    movedLongitude: numeric('moved_longitude', { precision: 9, scale: 6, mode: 'number' }),
    siteUtility: text('site_utility'),
    supplyPhase: supplyPhase('supply_phase'),
    sanctionedLoadKw: numeric('sanctioned_load_kw', { precision: 8, scale: 2, mode: 'number' }),
  },
  (table) => [
    uniqueIndex('deal_card_tenant_ref_key').on(table.tenantId, table.externalRef),
    index('deal_card_tenant_customer_idx').on(table.tenantId, table.customerId),
    index('deal_card_tenant_owner_idx').on(table.tenantId, table.ownerUserId),
    check('deal_card_number_not_negative', sql`${table.cardNumber} >= 0`),
    check(
      'deal_card_won_has_its_day',
      sql`(${table.state} = 'won') = (${table.wonAt} is not null)`,
    ),
    check(
      'deal_card_version_only_when_won',
      sql`${table.wonProposalVersionId} is null or ${table.state} = 'won'`,
    ),
    check('deal_card_bill_not_negative', sql`${table.monthlyBillMinor} >= 0`),
    check('deal_card_load_above_zero', sql`${table.sanctionedLoadKw} > 0`),
    check(
      'deal_card_pin_whole',
      sql`(${table.siteLatitude} is null) = (${table.siteLongitude} is null)`,
    ),
    check(
      'deal_card_pin_on_globe',
      sql`${table.siteLatitude} between -90 and 90 and ${table.siteLongitude} between -180 and 180`,
    ),
    check(
      'deal_card_moved_whole',
      sql`(${table.movedLatitude} is null) = (${table.movedLongitude} is null)`,
    ),
    check(
      'deal_card_moved_on_globe',
      sql`${table.movedLatitude} between -90 and 90 and ${table.movedLongitude} between -180 and 180`,
    ),
    check(
      'deal_card_district_has_its_area',
      sql`${table.siteDistrict} is null or ${table.siteArea} is not null`,
    ),
  ],
);

/**
 * A person a customer named beside themselves: who a link of their own can be made for. One that a
 * later card leaves out is marked and no longer offered, and the links made for them keep the name.
 *
 * Tenant-scoped, all four always. SELECT, INSERT and UPDATE for `app_user`; never deleted.
 */
export const dealContact = pgTable(
  'deal_contact',
  {
    id: id(),
    tenantId: tenantId(),
    /** `deal_card.customer_id`. */
    customerId: uuid('customer_id').notNull(),
    /** The product's own id of the contact. */
    externalRef: text('external_ref').notNull(),
    name: text('name').notNull(),
    removedAt: instant('removed_at'),
  },
  (table) => [
    uniqueIndex('deal_contact_tenant_customer_ref_key').on(
      table.tenantId,
      table.customerId,
      table.externalRef,
    ),
  ],
);
