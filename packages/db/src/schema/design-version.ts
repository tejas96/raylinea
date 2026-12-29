import { sql } from 'drizzle-orm';
import {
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
import { type DesignDocumentEnvelope, design } from './design';
import { userAccount } from './identity';
import { tenant } from './tenant';

/** What a version holds beside its drawing; the whole is parsed by the studio's contract (`designVersionFactsSchema`), never here. */
export interface DesignVersionFactsEnvelope {
  readonly packVersion: string;
}

/**
 * One version of a design, as it was when a paper or a proposal of it was made, or when it was signed or sent
 * back: the drawing (`body`), and in `facts` the site it was made for, its weather, and what was counted from it. A paper, a proposal and a sign
 * name the version they are of, so what was printed or signed can always be read again though the design went on.
 * It holds no price: a new rate is no new design.
 *
 * `number` is the N of "Version N", counted per design under the lead's row lock. `saved_version` is the save it
 * was made from (`design_document.version`). The same content is one version, so an undo leads back to the
 * number it had. A copy of a design starts with none.
 *
 * Tenant-scoped, all four: SELECT and INSERT for `app_user`. No UPDATE and no DELETE.
 */
export const designVersion = pgTable(
  'design_version',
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
    number: integer('number').notNull(),
    savedVersion: integer('saved_version').notNull(),
    body: jsonb('body').$type<DesignDocumentEnvelope>().notNull(),
    facts: jsonb('facts').$type<DesignVersionFactsEnvelope>().notNull(),
    /** Of what is built, where, what it takes, its year in kWh and, where it is known, its yearly fall: the same content is the same version. */
    contentHash: text('content_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull(),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => userAccount.id),
  },
  (table) => [
    uniqueIndex('design_version_tenant_design_number_key').on(
      table.tenantId,
      table.designId,
      table.number,
    ),
    uniqueIndex('design_version_tenant_design_content_key').on(
      table.tenantId,
      table.designId,
      table.contentHash,
    ),
    check('design_version_number_counts', sql`${table.number} >= 1`),
    check('design_version_saved_counts', sql`${table.savedVersion} >= 1`),
    check('design_version_body_is_object', sql`jsonb_typeof(${table.body}) = 'object'`),
    check('design_version_facts_is_object', sql`jsonb_typeof(${table.facts}) = 'object'`),
  ],
);
