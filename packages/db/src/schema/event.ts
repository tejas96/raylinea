import type { EventChanges, EventFacts } from '@raylinea/domain';
import { isNotNull, isNull } from 'drizzle-orm';
import { index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { companyRowColumns } from './company-row';

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

/** What happened, to what, by whom. Only added to; the log, timelines, notices and automations read it. */
export const event = pgTable(
  'event',
  {
    ...companyRowColumns(),
    at: at('at').notNull(),
    type: text('type').notNull(),
    subjectKind: text('subject_kind').notNull(),
    subjectId: uuid('subject_id').notNull(),
    subjectLabel: text('subject_label'),
    customerId: uuid('customer_id'),
    leadId: uuid('lead_id'),
    projectId: uuid('project_id'),
    actorKind: text('actor_kind').notNull(),
    actorId: uuid('actor_id'),
    actorName: text('actor_name'),
    actorRole: text('actor_role'),
    /** Who really did it, when somebody acted as the actor. */
    actingId: uuid('acting_id'),
    actingName: text('acting_name'),
    changes: jsonb('changes').$type<EventChanges>().notNull(),
    facts: jsonb('facts').$type<EventFacts>().notNull(),
    address: text('address'),
    device: text('device'),
    requestId: text('request_id'),
  },
  (table) => [
    index('event_tenant_at_idx').on(
      table.tenantId,
      table.at.desc().nullsLast(),
      table.id.desc().nullsLast(),
    ),
    index('event_tenant_subject_idx').on(
      table.tenantId,
      table.subjectKind,
      table.subjectId,
      table.at.desc().nullsLast(),
    ),
    index('event_tenant_actor_idx').on(table.tenantId, table.actorId, table.at.desc().nullsLast()),
    index('event_tenant_customer_idx')
      .on(table.tenantId, table.customerId, table.at.desc().nullsLast())
      .where(isNotNull(table.customerId)),
    index('event_tenant_lead_idx')
      .on(table.tenantId, table.leadId, table.at.desc().nullsLast())
      .where(isNotNull(table.leadId)),
    index('event_tenant_project_idx')
      .on(table.tenantId, table.projectId, table.at.desc().nullsLast())
      .where(isNotNull(table.projectId)),
  ],
);

/** One line for one person about one event. */
export const notice = pgTable(
  'notice',
  {
    ...companyRowColumns(),
    membershipId: uuid('membership_id').notNull(),
    eventId: uuid('event_id').notNull(),
    kind: text('kind').notNull(),
    subjectKind: text('subject_kind').notNull(),
    subjectId: uuid('subject_id').notNull(),
    subjectLabel: text('subject_label'),
    actorName: text('actor_name'),
    facts: jsonb('facts').$type<EventFacts>().notNull(),
    createdAt: at('created_at').notNull(),
    readAt: at('read_at'),
  },
  (table) => [
    uniqueIndex('notice_once_key').on(table.tenantId, table.eventId, table.membershipId),
    index('notice_tenant_person_idx').on(
      table.tenantId,
      table.membershipId,
      table.createdAt.desc().nullsLast(),
      table.id.desc().nullsLast(),
    ),
    index('notice_tenant_unread_idx')
      .on(table.tenantId, table.membershipId)
      .where(isNull(table.readAt)),
  ],
);
