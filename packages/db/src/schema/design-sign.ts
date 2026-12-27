import { DESIGN_SIGN_KINDS, SIGN_OFF_DECISIONS } from '@raylinea/domain';
import { sql } from 'drizzle-orm';
import { check, index, jsonb, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { design } from './design';
import { designVersion } from './design-version';
import { file } from './file';
import { userAccount } from './identity';
import { tenant } from './tenant';

/** pgEnums hand-mirror domain's tuples (invariant `enum-parity` proves each pair equal). */
export const designSignKind = pgEnum('design_sign_kind', DESIGN_SIGN_KINDS);
export const designSignDecision = pgEnum('design_sign_decision', SIGN_OFF_DECISIONS);

/** What a line says; the whole is parsed by the studio's contract (`designSignSaidSchema`), never here. */
export interface DesignSignSaidEnvelope {
  readonly ticks: readonly unknown[];
}

const person = (name: string) => uuid(name).references(() => userAccount.id);

/**
 * The sign log of a design: who signed its steel or its electric part, sent it back, or took a sign back, each of
 * one version of it. The newest line of a kind decides (`signOffOf`), and a sign counts while the design still
 * reads as that version did, so nothing here says "valid". A copy of a design starts with no line.
 *
 * Tenant-scoped, all four: SELECT and INSERT for `app_user`. No UPDATE and no DELETE: a change of mind is a line
 * of its own.
 */
export const designSign = pgTable(
  'design_sign',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenant.id),
    designId: uuid('design_id')
      .notNull()
      .references(() => design.id),
    designVersionId: uuid('design_version_id')
      .notNull()
      .references(() => designVersion.id),
    kind: designSignKind('kind').notNull(),
    decision: designSignDecision('decision').notNull(),
    said: jsonb('said').$type<DesignSignSaidEnvelope>().notNull(),
    /** Who gets a design that was sent back. */
    sentTo: person('sent_to'),
    /** The paper that an engineer from outside signed. */
    paperFileId: uuid('paper_file_id').references(() => file.id),
    decidedAt: timestamp('decided_at', { withTimezone: true, mode: 'date' }).notNull(),
    decidedBy: person('decided_by').notNull(),
  },
  (table) => [
    index('design_sign_tenant_design_decided_idx').on(
      table.tenantId,
      table.designId,
      table.kind,
      table.decidedAt,
    ),
    check('design_sign_said_is_object', sql`jsonb_typeof(${table.said}) = 'object'`),
    check(
      'design_sign_sent_to_goes_with_returned',
      sql`(${table.decision} = 'returned') = (${table.sentTo} is not null)`,
    ),
    check(
      'design_sign_paper_goes_with_approved',
      sql`${table.paperFileId} is null or ${table.decision} = 'approved'`,
    ),
  ],
);

/**
 * Who was asked to sign a design, by whom, with what note. It opens this one design to that person for as long as
 * their role may sign, and nothing else of its lead. A copy of a design starts with none.
 *
 * Tenant-scoped, all four: SELECT and INSERT for `app_user`. No UPDATE and no DELETE.
 */
export const designSignAsk = pgTable(
  'design_sign_ask',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenant.id),
    designId: uuid('design_id')
      .notNull()
      .references(() => design.id),
    askedUserId: person('asked_user_id').notNull(),
    note: text('note'),
    askedAt: timestamp('asked_at', { withTimezone: true, mode: 'date' }).notNull(),
    askedBy: person('asked_by').notNull(),
  },
  (table) => [
    index('design_sign_ask_tenant_design_asked_idx').on(
      table.tenantId,
      table.designId,
      table.askedAt,
    ),
    index('design_sign_ask_tenant_person_idx').on(
      table.tenantId,
      table.askedUserId,
      table.designId,
    ),
  ],
);
