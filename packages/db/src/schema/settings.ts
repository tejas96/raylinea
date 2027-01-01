import type {
  BankDetails,
  BankDetailsTyped,
  CoverPicture,
  Letterhead,
  PromptPointStates,
  ProposalCover,
  ProposalSection,
  RichTextValue,
  StepStates,
  TimelinePhase,
} from '@raylinea/domain';
import { sql } from 'drizzle-orm';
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
import { uuidv7 } from '../uuid';
import { creationKeyColumns } from './creation-key';
import { file } from './file';
import { userAccount } from './identity';
import { tenant } from './tenant';

const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

const id = () =>
  uuid('id')
    .primaryKey()
    .$defaultFn(() => uuidv7());

const tenantId = () =>
  uuid('tenant_id')
    .notNull()
    .references(() => tenant.id);

/**
 * Tenant settings: every setting's one home, one row a consumer can index, no
 * settings JSONB. A tenant that never writes any of these still works — the effective read fills
 * the platform default in domain — so absence is a state, never an error. Every table
 * is tenant-scoped, all four always; a one-per-tenant setting carries a unique key on `tenant_id`
 * so a save is an upsert and two rows can never disagree.
 */

/**
 * The company's identity facts beyond the signup ones: the address, its
 * postal code, the logo's pointer, the bank details and the bank details typed half way. Company
 * name, city and the two declarations stay on `tenant`. One row per tenant, empty from
 * creation.
 */
export const businessProfile = pgTable(
  'business_profile',
  {
    id: id(),
    tenantId: tenantId(),
    address: text('address'),
    postalCode: text('postal_code'),
    /** The stored file that is the logo; the api takes only the company's own confirmed image. */
    logoFileId: uuid('logo_file_id').references(() => file.id),
    /** How a customer reaches the company itself; empty leaves the line out of a paper. */
    phoneE164: text('phone_e164'),
    email: text('email'),
    website: text('website'),
    /** The four bank facts under market-neutral names; financial (sensitive-data register). */
    bankDetails: jsonb('bank_details').$type<BankDetails>(),
    /** One to three bank facts typed and not yet bank details; financial (sensitive-data register). */
    bankDetailsTyped: jsonb('bank_details_typed').$type<BankDetailsTyped>(),
    createdAt: instant('created_at').notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (table) => [uniqueIndex('business_profile_tenant_key').on(table.tenantId)],
);

/**
 * One tax registration of a type the tenant's market declares. The type is
 * `text` validated against `pack.tax`, never a closed enum; the value is a regulated
 * identifier (sensitive-data register). Empty until the first proposal forces the prompt.
 */
export const taxRegistration = pgTable(
  'tax_registration',
  {
    id: id(),
    tenantId: tenantId(),
    registrationType: text('registration_type').notNull(),
    value: text('value').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('tax_registration_tenant_type_key').on(table.tenantId, table.registrationType),
  ],
);

/**
 * Where setup stands: the step to resume at, each step's answer, and each
 * prompt-point's one life. One row per tenant from creation; `resume_step` is null once the
 * corridor is closed. The vocabularies and the transitions are domain's.
 */
export const onboardingProgress = pgTable(
  'onboarding_progress',
  {
    id: id(),
    tenantId: tenantId(),
    resumeStep: text('resume_step'),
    stepStates: jsonb('step_states').$type<StepStates>().notNull(),
    promptPointStates: jsonb('prompt_point_states').$type<PromptPointStates>().notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (table) => [uniqueIndex('onboarding_progress_tenant_key').on(table.tenantId)],
);

/**
 * Customer-document branding only: the brand colour and the letterhead's
 * text. The compliant shades are derived on every read and never stored; the logo is the profile's
 * (`business_profile.logo_file_id`) and letterhead imagery arrives with its own slice. One row per
 * tenant, absent until first saved.
 */
export const brandingSettings = pgTable(
  'branding_settings',
  {
    id: id(),
    tenantId: tenantId(),
    brandColour: text('brand_colour'),
    letterhead: jsonb('letterhead').$type<Letterhead>(),
    updatedAt: instant('updated_at').notNull(),
    /** Who saved it last; null on a row written before the column. */
    updatedBy: uuid('updated_by').references(() => userAccount.id),
  },
  (table) => [uniqueIndex('branding_settings_tenant_key').on(table.tenantId)],
);

/**
 * The document defaults: the cover's achievements block, the section set and
 * the one default T&C body. Bank details are read from the profile. One row per
 * tenant, absent until first saved; sent documents never change when it does.
 */
export const proposalTemplateSettings = pgTable(
  'proposal_template_settings',
  {
    id: id(),
    tenantId: tenantId(),
    cover: jsonb('cover').$type<ProposalCover>(),
    sectionsIncluded: text('sections_included').array().$type<ProposalSection[]>().notNull(),
    /** Null while the terms are the platform's, which read in each reader's words. */
    defaultTerms: jsonb('default_terms').$type<RichTextValue>(),
    /** The picture a new proposal's cover starts with; null is the platform's first. */
    coverPicture: jsonb('cover_picture').$type<CoverPicture>(),
    updatedAt: instant('updated_at').notNull(),
    /** Who saved it last; null on a row written before the column. */
    updatedBy: uuid('updated_by').references(() => userAccount.id),
  },
  (table) => [uniqueIndex('proposal_template_settings_tenant_key').on(table.tenantId)],
);

/** The project-timeline template: ordered phases, each a name and a description. One per tenant. */
export const timelineTemplate = pgTable(
  'timeline_template',
  {
    id: id(),
    tenantId: tenantId(),
    /** Null while the phases are the platform's, which read in each reader's words. */
    phases: jsonb('phases').$type<TimelinePhase[]>(),
    updatedAt: instant('updated_at').notNull(),
    /** Who saved it last; null on a row written before the column. */
    updatedBy: uuid('updated_by').references(() => userAccount.id),
  },
  (table) => [uniqueIndex('timeline_template_tenant_key').on(table.tenantId)],
);

/**
 * A named payment-term template: two seeded at creation, exactly one default — a
 * partial unique key holds that — archived never deleted, and generated documents carry their own
 * snapshot. `changed_at` is null while the seeded split is untouched, which is what lets
 * the effective read call it the platform's until the tenant makes it their own.
 */
export const trancheTemplate = pgTable(
  'tranche_template',
  {
    id: id(),
    tenantId: tenantId(),
    name: text('name').notNull(),
    isDefault: boolean('is_default').notNull(),
    archived: boolean('archived').notNull(),
    createdAt: instant('created_at').notNull(),
    changedAt: instant('changed_at'),
    /** Who made the newest create or save; null on a seeded row and on one saved before it was kept. */
    changedBy: uuid('changed_by').references(() => userAccount.id),
    archivedAt: instant('archived_at'),
    ...creationKeyColumns(),
  },
  (table) => [
    /** An add retried with its key finds the template it made. */
    uniqueIndex('tranche_template_tenant_creation_key')
      .on(table.tenantId, table.creationKey)
      .where(sql`${table.creationKey} is not null`),
    /** The list and the builder's default read. */
    index('tranche_template_tenant_archived_default_idx').on(
      table.tenantId,
      table.archived,
      table.isDefault,
    ),
    /** Exactly one default per tenant, held by the database and not by a promise. */
    uniqueIndex('tranche_template_tenant_default_key')
      .on(table.tenantId)
      .where(sql`${table.isDefault}`),
  ],
);

/**
 * One row of a payment-term template: a label per language, a share in whole basis points
 * (10 000 is the whole — domain's `allocationVerdict` is the one sum rule), and the chain stage
 * it falls due on — `text` validated against `PROJECT_STAGES` until M08 mirrors the pgEnum.
 */
export const trancheTemplateLine = pgTable(
  'tranche_template_line',
  {
    id: id(),
    tenantId: tenantId(),
    trancheTemplateId: uuid('tranche_template_id')
      .notNull()
      .references(() => trancheTemplate.id),
    position: integer('position').notNull(),
    label: text('label').notNull(),
    shareBasisPoints: integer('share_basis_points').notNull(),
    dueOnStage: text('due_on_stage').notNull(),
  },
  (table) => [
    uniqueIndex('tranche_template_line_tenant_template_position_key').on(
      table.tenantId,
      table.trancheTemplateId,
      table.position,
    ),
    /** Every line of one template, in one read. */
    index('tranche_template_line_template_idx').on(table.trancheTemplateId),
  ],
);

/**
 * A tenant-added holiday: narrows the calling calendar on top of the pack's floor and
 * never widens past it. A DAY, no zone — its readers compare on the tenant's clock.
 */
export const tenantHoliday = pgTable(
  'tenant_holiday',
  {
    id: id(),
    tenantId: tenantId(),
    date: date('date', { mode: 'string' }).notNull(),
    label: text('label').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (table) => [uniqueIndex('tenant_holiday_tenant_date_key').on(table.tenantId, table.date)],
);
