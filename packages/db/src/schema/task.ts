import type { TaskKind } from '@raylinea/domain';
import { isNotNull, sql } from 'drizzle-orm';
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

/** One thing to do by one person: a to-do, and later the tasks of a project too. */
export const task = pgTable(
  'task',
  {
    ...companyRowColumns(),
    /** `followUp` and `visit` belong to a lead, which has one open of each. */
    kind: text('kind').$type<TaskKind>().notNull().default('todo'),
    title: text('title').notNull(),
    note: text('note'),
    assigneeId: uuid('assignee_id').notNull(),
    /** `null` for one that the product made. */
    giverId: uuid('giver_id'),
    dueOn: date('due_on', { mode: 'string' }),
    /** `HH:MM` on the company's clock. */
    dueTime: text('due_time'),
    remindAt: at('remind_at'),
    remindedAt: at('reminded_at'),
    subjectKind: text('subject_kind'),
    subjectId: uuid('subject_id'),
    customerId: uuid('customer_id'),
    leadId: uuid('lead_id'),
    projectId: uuid('project_id'),
    /** What made it, when no person did: the same rule on the same event finds its task again. */
    sourceKey: text('source_key'),
    ...creationKeyColumns(),
    doneAt: at('done_at'),
    doneBy: uuid('done_by'),
    version: integer('version').notNull(),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
    updatedBy: uuid('updated_by'),
    archivedAt: at('archived_at'),
  },
  (table) => [
    uniqueIndex('task_tenant_creation_key')
      .on(table.tenantId, table.creationKey)
      .where(isNotNull(table.creationKey)),
    uniqueIndex('task_tenant_source_key')
      .on(table.tenantId, table.sourceKey)
      .where(isNotNull(table.sourceKey)),
    index('task_tenant_assignee_due_idx').on(table.tenantId, table.assigneeId, table.dueOn),
    index('task_tenant_giver_due_idx').on(table.tenantId, table.giverId, table.dueOn),
    index('task_tenant_subject_idx').on(table.tenantId, table.subjectKind, table.subjectId),
    uniqueIndex('task_tenant_lead_kind_key')
      .on(table.tenantId, table.leadId, table.kind)
      .where(
        sql`${table.kind} <> 'todo' and ${table.doneAt} is null and ${table.archivedAt} is null`,
      ),
    index('task_tenant_lead_idx')
      .on(table.tenantId, table.leadId, table.dueOn)
      .where(isNotNull(table.leadId)),
    index('task_tenant_customer_idx')
      .on(table.tenantId, table.customerId, table.dueOn)
      .where(isNotNull(table.customerId)),
    index('task_remind_idx')
      .on(table.remindAt)
      .where(
        sql`${table.remindedAt} is null and ${table.doneAt} is null and ${table.archivedAt} is null`,
      ),
  ],
);
