import type {
  ConsentPurpose,
  ConsentState,
  ConsentWay,
  ContactChannel,
  DataRequest,
  SubjectKind,
  TalkKind,
  TalkResult,
} from '@raylinea/domain';
import { isNotNull, isNull, sql } from 'drizzle-orm';
import {
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { companyRowColumns } from './company-row';
import { creationKeyColumns } from './creation-key';

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

/** A call, a visit or a message, as the person who did it writes it down. */
export const talk = pgTable(
  'talk',
  {
    ...companyRowColumns(),
    customerId: uuid('customer_id').notNull(),
    leadId: uuid('lead_id'),
    kind: text('kind').$type<TalkKind>().notNull(),
    channel: text('channel').$type<ContactChannel>(),
    result: text('result').$type<TalkResult>().notNull(),
    note: text('note'),
    at: at('at').notNull(),
    doneBy: uuid('done_by'),
    ...creationKeyColumns(),
    createdAt: at('created_at').notNull(),
    archivedAt: at('archived_at'),
  },
  (table) => [
    uniqueIndex('talk_tenant_creation_key')
      .on(table.tenantId, table.creationKey)
      .where(isNotNull(table.creationKey)),
    index('talk_tenant_lead_idx').on(table.tenantId, table.leadId, table.at.desc().nullsLast()),
    index('talk_tenant_customer_idx').on(
      table.tenantId,
      table.customerId,
      table.at.desc().nullsLast(),
    ),
  ],
);

/** A word of the team about any record. Never shown to a customer or a partner. */
export const note = pgTable(
  'note',
  {
    ...companyRowColumns(),
    subjectKind: text('subject_kind').$type<SubjectKind>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    customerId: uuid('customer_id'),
    leadId: uuid('lead_id'),
    projectId: uuid('project_id'),
    text: text('text').notNull(),
    mentions: uuid('mentions').array().notNull(),
    writtenBy: uuid('written_by'),
    ...creationKeyColumns(),
    version: integer('version').notNull(),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
    archivedAt: at('archived_at'),
  },
  (table) => [
    uniqueIndex('note_tenant_creation_key')
      .on(table.tenantId, table.creationKey)
      .where(isNotNull(table.creationKey)),
    index('note_tenant_subject_idx').on(
      table.tenantId,
      table.subjectKind,
      table.subjectId,
      table.createdAt.desc().nullsLast(),
    ),
    index('note_tenant_customer_idx')
      .on(table.tenantId, table.customerId, table.createdAt.desc().nullsLast())
      .where(isNotNull(table.customerId)),
  ],
);

/** Each yes and each stop of a person. The newest one counts; none is ever changed or taken away. */
export const consent = pgTable(
  'consent',
  {
    ...companyRowColumns(),
    customerId: uuid('customer_id').notNull(),
    channel: text('channel').$type<ContactChannel>().notNull(),
    purpose: text('purpose').$type<ConsentPurpose>().notNull(),
    state: text('state').$type<ConsentState>().notNull(),
    way: text('way').$type<ConsentWay>().notNull(),
    /** The number or the address that it was said for. */
    contact: text('contact'),
    words: text('words'),
    fileId: uuid('file_id'),
    at: at('at').notNull(),
    writtenBy: uuid('written_by'),
    createdAt: at('created_at').notNull(),
  },
  (table) => [
    index('consent_tenant_customer_idx').on(
      table.tenantId,
      table.customerId,
      table.at.desc().nullsLast(),
      table.id.desc().nullsLast(),
    ),
    index('consent_tenant_contact_idx')
      .on(table.tenantId, table.contact, table.at.desc().nullsLast())
      .where(isNotNull(table.contact)),
  ],
);

/** A paper of a customer. Its files hang on it with the subject `paper`. */
export const customerPaper = pgTable(
  'customer_paper',
  {
    ...companyRowColumns(),
    customerId: uuid('customer_id').notNull(),
    type: text('type').notNull(),
    /** What an `other` one is. */
    name: text('name'),
    askedAt: at('asked_at'),
    askedBy: uuid('asked_by'),
    askedWay: text('asked_way').$type<ContactChannel>(),
    receivedAt: at('received_at'),
    checkedAt: at('checked_at'),
    checkedBy: uuid('checked_by'),
    version: integer('version').notNull(),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
  },
  (table) => [
    uniqueIndex('customer_paper_type_key')
      .on(table.tenantId, table.customerId, table.type)
      .where(sql`${table.type} <> 'other'`),
    index('customer_paper_tenant_customer_idx').on(
      table.tenantId,
      table.customerId,
      table.createdAt,
    ),
  ],
);

/** A person asks what we have about them, or wants it changed or gone. */
export const dataRequest = pgTable(
  'data_request',
  {
    ...companyRowColumns(),
    customerId: uuid('customer_id').notNull(),
    kind: text('kind').$type<DataRequest>().notNull(),
    way: text('way').$type<ConsentWay>().notNull(),
    askedOn: date('asked_on', { mode: 'string' }).notNull(),
    confirmBy: date('confirm_by', { mode: 'string' }),
    confirmedAt: at('confirmed_at'),
    answerBy: date('answer_by', { mode: 'string' }),
    answeredAt: at('answered_at'),
    answeredBy: uuid('answered_by'),
    answer: text('answer'),
    /** The last day on which somebody was told that it is due. */
    remindedOn: date('reminded_on', { mode: 'string' }),
    version: integer('version').notNull(),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
  },
  (table) => [
    index('data_request_tenant_customer_idx').on(table.tenantId, table.customerId),
    index('data_request_tenant_open_idx')
      .on(table.tenantId, table.answerBy)
      .where(isNull(table.answeredAt)),
  ],
);
