import { HOUSE_PICTURES } from '@raylinea/domain';
import { boolean, index, pgEnum, pgTable, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { designVersion } from './design-version';
import { file } from './file';
import { userAccount } from './identity';
import { tenant } from './tenant';

export const housePicture = pgEnum('house_picture', HOUSE_PICTURES);

/**
 * One picture of the house, taken of a version of its design by the device that made the proposal. A version is
 * given all of them in one write, and keeps those: a proposal names their files, and the one that was sent goes on
 * showing them.
 *
 * `google_map`: Google's map lies under the house in it, so its credit is printed with it.
 *
 * Tenant-scoped, all four: SELECT and INSERT for `app_user`. No UPDATE and no DELETE.
 */
export const designVersionHouse = pgTable(
  'design_version_house',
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
    picture: housePicture('picture').notNull(),
    fileId: uuid('file_id')
      .notNull()
      .references(() => file.id),
    googleMap: boolean('google_map').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull(),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => userAccount.id),
  },
  (table) => [
    uniqueIndex('design_version_house_tenant_version_picture_key').on(
      table.tenantId,
      table.designVersionId,
      table.picture,
    ),
    index('design_version_house_file_idx').on(table.fileId),
  ],
);
