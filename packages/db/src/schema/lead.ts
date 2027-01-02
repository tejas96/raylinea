import type { Outcome, OwnValue, StageMeaning } from '@raylinea/domain';
import { isNotNull, sql } from 'drizzle-orm';
import {
  bigint,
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
import { creationKeyColumns } from './creation-key';

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

/** The sale to a customer for one house: where it stands, whose it is, what it is worth. */
export const lead = pgTable(
  'lead',
  {
    ...companyRowColumns(),
    customerId: uuid('customer_id').notNull(),
    siteId: uuid('site_id').notNull(),
    boardId: uuid('board_id').notNull(),
    stageId: uuid('stage_id').notNull(),
    /** The stage's own, kept here for the counts. */
    outcome: text('outcome').$type<Outcome>().notNull(),
    stageSince: at('stage_since').notNull(),
    /** The moves that came by themselves already: none comes twice, so a person can move the lead back. */
    movesDone: text('moves_done').array().$type<StageMeaning[]>().notNull(),
    ownerId: uuid('owner_id'),
    designerId: uuid('designer_id'),
    partnerId: uuid('partner_id'),
    source: text('source').notNull(),
    /** How they pay (`pack.payments.financing`), and who lends. */
    pays: text('pays'),
    lender: text('lender'),
    valueAmount: bigint('value_amount', { mode: 'number' }),
    sizeKwp: doublePrecision('size_kwp'),
    lostReason: text('lost_reason'),
    lostNote: text('lost_note'),
    closedAt: at('closed_at'),
    /** The company's own fields, by their id. */
    own: jsonb('own').$type<Readonly<Record<string, OwnValue>>>().notNull(),
    arrivedAt: at('arrived_at').notNull(),
    askedAgainAt: at('asked_again_at'),
    /** When somebody must have tried to reach them; `null` for one that came closed or from a list. */
    answerDueAt: at('answer_due_at'),
    lateToldAt: at('late_told_at'),
    triedAt: at('tried_at'),
    reachedAt: at('reached_at'),
    lastTalkAt: at('last_talk_at'),
    importId: uuid('import_id'),
    mergedInto: uuid('merged_into'),
    ...creationKeyColumns(),
    version: integer('version').notNull(),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
    archivedAt: at('archived_at'),
  },
  (table) => [
    uniqueIndex('lead_tenant_creation_key')
      .on(table.tenantId, table.creationKey)
      .where(isNotNull(table.creationKey)),
    index('lead_tenant_arrived_idx').on(
      table.tenantId,
      table.arrivedAt.desc().nullsLast(),
      table.id.desc().nullsLast(),
    ),
    index('lead_tenant_stage_idx').on(
      table.tenantId,
      table.stageId,
      table.arrivedAt.desc().nullsLast(),
    ),
    index('lead_tenant_owner_idx').on(
      table.tenantId,
      table.ownerId,
      table.arrivedAt.desc().nullsLast(),
    ),
    index('lead_tenant_designer_idx')
      .on(table.tenantId, table.designerId)
      .where(isNotNull(table.designerId)),
    index('lead_tenant_partner_idx')
      .on(table.tenantId, table.partnerId)
      .where(isNotNull(table.partnerId)),
    index('lead_tenant_customer_idx').on(
      table.tenantId,
      table.customerId,
      table.arrivedAt.desc().nullsLast(),
    ),
    index('lead_tenant_import_idx')
      .on(table.tenantId, table.importId)
      .where(isNotNull(table.importId)),
    index('lead_answer_due_idx')
      .on(table.answerDueAt)
      .where(
        sql`${table.triedAt} is null and ${table.lateToldAt} is null and ${table.answerDueAt} is not null and ${table.archivedAt} is null`,
      ),
  ],
);
