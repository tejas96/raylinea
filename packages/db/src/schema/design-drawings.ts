import { sql } from 'drizzle-orm';
import {
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { designVersion } from './design-version';
import { file } from './file';
import { userAccount } from './identity';
import { tenant } from './tenant';

/**
 * One set of the sheets of a version of a design, as the server drew them: its lines and its words, with no frame. A
 * version has one for each sign and for each reader of its papers, and another where its sheets came out another: a
 * customer renamed, a height that a person said is right, the weather known since, a later release that draws more. A
 * sheet that a sign names stays in a later set as it was signed. A sign and a paper name their set, so what was signed
 * or sent goes on showing it.
 *
 * Tenant-scoped, all four: SELECT and INSERT for `app_user`. No UPDATE and no DELETE.
 */
export const designVersionDrawings = pgTable(
  'design_version_drawings',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenant.id),
    designVersionId: uuid('design_version_id')
      .notNull()
      .references(() => designVersion.id),
    /** Parsed by the studio's contracts (`drawingPageSchema`), never here. */
    sheets: jsonb('sheets').$type<readonly unknown[]>().notNull(),
    /** Of `sheets`: the same drawn again is the same set. */
    contentHash: text('content_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull(),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => userAccount.id),
  },
  (table) => [
    uniqueIndex('design_version_drawings_tenant_version_content_key').on(
      table.tenantId,
      table.designVersionId,
      table.contentHash,
    ),
    check('design_version_drawings_sheets_is_array', sql`jsonb_typeof(${table.sheets}) = 'array'`),
  ],
);

/**
 * One picture of the 3D of a version of a design, as its drawings show it, taken by a device of a person who may change
 * the design. The first one of a name stays: a set of sheets says the name, and a paper that was sent goes on showing
 * the same picture.
 *
 * Tenant-scoped, all four: SELECT and INSERT for `app_user`. No UPDATE and no DELETE.
 */
export const designVersionView = pgTable(
  'design_version_view',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenant.id),
    designVersionId: uuid('design_version_id')
      .notNull()
      .references(() => designVersion.id),
    /** What the domain calls it (`PICTURE_NAME`): a later release may have more of them. */
    view: text('view').notNull(),
    fileId: uuid('file_id')
      .notNull()
      .references(() => file.id),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull(),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => userAccount.id),
  },
  (table) => [
    uniqueIndex('design_version_view_tenant_version_view_key').on(
      table.tenantId,
      table.designVersionId,
      table.view,
    ),
    index('design_version_view_file_idx').on(table.fileId),
  ],
);
