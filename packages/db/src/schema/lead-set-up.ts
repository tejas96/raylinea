import type {
  ChoiceList,
  CustomerType,
  OwnFieldKind,
  Place,
  StageMeaning,
  StagePhase,
  StageTone,
  StartBoardKey,
} from '@raylinea/domain';
import { isNotNull, sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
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
const changed = () => ({
  updatedAt: at('updated_at').notNull(),
  updatedBy: uuid('updated_by'),
});

export const leadBoard = pgTable(
  'lead_board',
  {
    ...companyRowColumns(),
    /** One of ours, whose name is a word until the company writes its own. */
    key: text('key').$type<StartBoardKey>(),
    name: text('name'),
    types: text('types').array().$type<CustomerType[]>().notNull(),
    /** It takes every lead that no other board takes. */
    isRest: boolean('is_rest').notNull(),
    position: integer('position').notNull(),
    version: integer('version').notNull(),
    ...changed(),
  },
  (table) => [
    index('lead_board_tenant_idx').on(table.tenantId, table.position, table.id),
    uniqueIndex('lead_board_tenant_key').on(table.tenantId, table.key).where(isNotNull(table.key)),
    uniqueIndex('lead_board_rest_key').on(table.tenantId).where(sql`${table.isRest}`),
  ],
);

export const leadStage = pgTable(
  'lead_stage',
  {
    ...companyRowColumns(),
    boardId: uuid('board_id').notNull(),
    /** `null` on a stage that the company added. */
    meaning: text('meaning').$type<StageMeaning>(),
    phase: text('phase').$type<StagePhase>().notNull(),
    name: text('name'),
    tone: text('tone').$type<StageTone>().notNull(),
    usualDays: integer('usual_days'),
    position: integer('position').notNull(),
    version: integer('version').notNull(),
    ...changed(),
  },
  (table) => [
    index('lead_stage_tenant_board_idx').on(table.tenantId, table.boardId, table.position),
    uniqueIndex('lead_stage_meaning_key')
      .on(table.tenantId, table.boardId, table.meaning)
      .where(isNotNull(table.meaning)),
  ],
);

/** Where leads come from and why they are lost: ours, the market's and the company's own in one list. */
export const leadChoice = pgTable(
  'lead_choice',
  {
    ...companyRowColumns(),
    list: text('list').$type<ChoiceList>().notNull(),
    /** What the leads store. */
    key: text('key').notNull(),
    /** `null` while it is one of ours, whose name is a word. */
    name: text('name'),
    isOff: boolean('is_off').notNull(),
    position: integer('position').notNull(),
    ...changed(),
  },
  (table) => [uniqueIndex('lead_choice_tenant_key').on(table.tenantId, table.list, table.key)],
);

/** What a company paid for a source in a month, in the currency's minor unit. */
export const leadSourceCost = pgTable(
  'lead_source_cost',
  {
    ...companyRowColumns(),
    source: text('source').notNull(),
    /** The first day of the month. */
    month: date('month', { mode: 'string' }).notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    ...changed(),
  },
  (table) => [
    uniqueIndex('lead_source_cost_tenant_key').on(table.tenantId, table.source, table.month),
  ],
);

/** How a company works with its leads. One row for each. */
export const leadRules = pgTable('lead_rules', {
  tenantId: uuid('tenant_id')
    .primaryKey()
    .references(() => tenant.id),
  /** New leads without an owner go to somebody by themselves. */
  givesOut: boolean('gives_out').notNull(),
  memberIds: uuid('member_ids').array().notNull(),
  lastGivenTo: uuid('last_given_to'),
  answerMinutes: integer('answer_minutes').notNull(),
  /** Days after an offer on which somebody asks about it; `null` for never. */
  followUpDays: integer('follow_up_days'),
  workFrom: text('work_from').notNull(),
  workTo: text('work_to').notNull(),
  /** 0 is Sunday. */
  workDays: integer('work_days').array().notNull(),
  /** Of new customers; `null` for the one of their region. */
  language: text('language'),
  /** Months after the last word until somebody who did not buy is cleared; `null` for never. */
  keepMonths: integer('keep_months'),
  clearedWarnedOn: date('cleared_warned_on', { mode: 'string' }),
  version: integer('version').notNull(),
  ...changed(),
});

/** A question that a company asks of its records and that we do not know of. */
export const ownField = pgTable(
  'own_field',
  {
    ...companyRowColumns(),
    subject: text('subject').notNull(),
    name: text('name').notNull(),
    kind: text('kind').$type<OwnFieldKind>().notNull(),
    options: text('options').array().notNull(),
    position: integer('position').notNull(),
    version: integer('version').notNull(),
    ...changed(),
    archivedAt: at('archived_at'),
  },
  (table) => [index('own_field_tenant_idx').on(table.tenantId, table.subject, table.position)],
);

export const territory = pgTable(
  'territory',
  {
    ...companyRowColumns(),
    name: text('name').notNull(),
    places: jsonb('places').$type<readonly Place[]>().notNull(),
    version: integer('version').notNull(),
    ...changed(),
  },
  (table) => [index('territory_tenant_idx').on(table.tenantId, table.name, table.id)],
);

export const territoryMember = pgTable(
  'territory_member',
  {
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenant.id),
    territoryId: uuid('territory_id').notNull(),
    memberId: uuid('member_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.tenantId, table.territoryId, table.memberId] })],
);
