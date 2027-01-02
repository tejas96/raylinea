import { isNull } from 'drizzle-orm';
import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { companyRowColumns } from './company-row';

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

/** What a person wrote to whoever runs the product, and the answer. */
export const supportMessage = pgTable(
  'support_message',
  {
    ...companyRowColumns(),
    memberId: uuid('member_id').notNull(),
    /** The address of the page they wrote about. */
    page: text('page'),
    language: text('language').notNull(),
    text: text('text').notNull(),
    sentAt: at('sent_at').notNull(),
    answer: text('answer'),
    answeredAt: at('answered_at'),
  },
  (table) => [
    index('support_message_tenant_member_idx').on(table.tenantId, table.memberId, table.sentAt),
    index('support_message_open_idx').on(table.sentAt).where(isNull(table.answeredAt)),
  ],
);
