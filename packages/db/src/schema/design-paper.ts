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

/**
 * A paper's envelope: the whole is parsed by the studio's contracts (`bomPaperContentSchema`,
 * `energyPaperContentSchema`, `drawingsPaperContentSchema`, `basisPaperContentSchema`, `handoverPaperContentSchema`,
 * `roofPaperContentSchema`, `paperSetContentSchema`), never here.
 */
export interface DesignPaperEnvelope {
  /** Which paper it is; a BOM says none. */
  readonly kind?: string;
  /** The company's own calendar day it was made on. */
  readonly day: string;
}

/**
 * One paper of a design as it was made: its words, its counts and, where it was made with rates, its money. One of
 * drawings names the set of sheets it shows (`designVersionDrawings`), and one that is a set names other papers. Its files, a PDF, a BOM's Excel, and the CAD
 * file and the pictures of drawings, are read from this row and that set, and kept as files of their own. A copy of a
 * design starts with no paper: a paper is of the drawing it was counted from.
 *
 * Tenant-scoped, all four: SELECT and INSERT for `app_user`. No UPDATE and no DELETE: what changed is a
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
    /** Of `content`, its day and its maker with it, and of its version: the same made again that day is the same paper. */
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
