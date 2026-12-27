import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { design } from './design';
import { designVersion } from './design-version';
import { userAccount } from './identity';
import { tenant } from './tenant';

/** A paper's envelope: the whole is parsed by the studio's contract (`bomPaperContentSchema`), never here. */
export interface DesignPaperEnvelope {
  readonly reader: string;
  readonly size: string;
}

/**
 * One paper of a design as it was made: its words, its counts and, where it was made with rates, its money.
 * Its PDF and its Excel are read from this row and kept as files of their own. A copy of a design starts
 * with no paper: a paper is of the drawing it was counted from.
 *
 * Tenant-scoped, all four: SELECT and INSERT for `app_user`. No UPDATE and no DELETE: a changed list is a
 * new paper, and one already sent still says what it said.
 */
export const designPaper = pgTable(
  'design_paper',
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
    /** The save of the design that the paper was counted from (`design_document.version`). */
    version: integer('version').notNull(),
    /** `null`: made by an app of before versions, which said no number. */
    designVersionId: uuid('design_version_id').references(() => designVersion.id),
    /** It holds money: only a person with the right to it may open its files. */
    withRates: boolean('with_rates').notNull(),
    content: jsonb('content').$type<DesignPaperEnvelope>().notNull(),
    /** Of `content`, whose day, maker and signs are in it: the same list made again that day is the same paper. */
    contentHash: text('content_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull(),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => userAccount.id),
  },
  (table) => [
    uniqueIndex('design_paper_tenant_design_content_key').on(
      table.tenantId,
      table.designId,
      table.contentHash,
    ),
    check('design_paper_content_is_object', sql`jsonb_typeof(${table.content}) = 'object'`),
    check('design_paper_version_counts', sql`${table.version} >= 0`),
  ],
);
