import { DRAWING_STAGES } from '@raylinea/domain';
import { sql } from 'drizzle-orm';
import { check, index, jsonb, pgEnum, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { design } from './design';
import { designVersion } from './design-version';
import { userAccount } from './identity';
import { tenant } from './tenant';

/** pgEnum hand-mirrors domain's tuple (invariant `enum-parity` proves the pair equal). */
export const drawingStage = pgEnum('drawing_stage', DRAWING_STAGES);

/**
 * What the drawings of a design say they are, the version that the crew builds from, and the changes on the site that
 * a person wrote. The newest line holds all of it; a design with none is for approval. A copy of a design starts with
 * none.
 *
 * Tenant-scoped, all four: SELECT and INSERT for `app_user`. No UPDATE and no DELETE: a change of mind is a line of
 * its own.
 */
export const designStage = pgTable(
  'design_stage',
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
    stage: drawingStage('stage').notNull(),
    /** The version that was last said to be for construction, and when. */
    constructionVersionId: uuid('construction_version_id').references(() => designVersion.id),
    constructionAt: timestamp('construction_at', { withTimezone: true, mode: 'date' }),
    /** The whole list of the written changes; parsed by the studio's contract (`siteChangesSchema`), never here. */
    changes: jsonb('changes').$type<readonly unknown[]>().notNull(),
    decidedAt: timestamp('decided_at', { withTimezone: true, mode: 'date' }).notNull(),
    decidedBy: uuid('decided_by')
      .notNull()
      .references(() => userAccount.id),
  },
  (table) => [
    index('design_stage_tenant_design_decided_idx').on(
      table.tenantId,
      table.designId,
      table.decidedAt,
    ),
    check('design_stage_changes_is_array', sql`jsonb_typeof(${table.changes}) = 'array'`),
    check(
      'design_stage_construction_has_its_day',
      sql`(${table.constructionVersionId} is null) = (${table.constructionAt} is null)`,
    ),
    check(
      'design_stage_construction_has_its_version',
      sql`${table.stage} <> 'construction' or ${table.constructionVersionId} is not null`,
    ),
  ],
);
