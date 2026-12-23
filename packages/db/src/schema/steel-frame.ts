import { STEEL_NAME_MAX } from '@raylinea/domain';
import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { creationKeyColumns } from './creation-key';
import { userAccount } from './identity';
import { tenant } from './tenant';

const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const person = (name: string) => uuid(name).references(() => userAccount.id);

/**
 * A company frame's envelope: the frame of the steel as the studio's own schema reads it, whole
 * (`ownSteelFrameSchema`), never here. Its `limits` are what its source names and its signer signed.
 */
export interface SteelFrameEnvelope {
  readonly ready: string;
  readonly limits: { readonly source: string };
}

/**
 * A company's own frame of the steel: kept once, for any of its designs to take. A
 * design copies the frame whole, so a change, a new signature or the archive here moves nothing in a
 * design that took it. `version` counts the changes: a change made on an older count is refused,
 * never merged. Who signed it, their number and the day were typed from the engineer's paper, by the
 * member `signed_by_user`; all four are there, or none, and the signer and number are never blank. A signed frame's steel never changes: a
 * change makes a new frame.
 *
 * Tenant-scoped, all four: SELECT, INSERT and UPDATE for `app_user`. No DELETE: an archived frame
 * stays, `archived_at` set.
 */
export const steelFrame = pgTable(
  'steel_frame',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenant.id),
    version: integer('version').notNull(),
    name: text('name').notNull(),
    frame: jsonb('frame').$type<SteelFrameEnvelope>().notNull(),
    signedBy: text('signed_by'),
    signedNumber: text('signed_number'),
    signedOn: date('signed_on', { mode: 'string' }),
    signedByUser: person('signed_by_user'),
    archivedAt: instant('archived_at'),
    createdAt: instant('created_at').notNull(),
    createdBy: person('created_by').notNull(),
    updatedAt: instant('updated_at').notNull(),
    updatedBy: person('updated_by').notNull(),
    ...creationKeyColumns(),
  },
  (table) => [
    /** The company's frames by name: the list a picker shows. */
    index('steel_frame_tenant_name_idx').on(table.tenantId, table.name, table.id),
    uniqueIndex('steel_frame_tenant_creation_key')
      .on(table.tenantId, table.creationKey)
      .where(sql`${table.creationKey} is not null`),
    check('steel_frame_version_counts', sql`${table.version} >= 1`),
    check(
      'steel_frame_name_given',
      sql`char_length(${table.name}) between 1 and ${sql.raw(String(STEEL_NAME_MAX))}`,
    ),
    check('steel_frame_frame_is_object', sql`jsonb_typeof(${table.frame}) = 'object'`),
    check(
      'steel_frame_signed_whole',
      sql`(${table.signedBy} is null) = (${table.signedNumber} is null) and (${table.signedBy} is null) = (${table.signedOn} is null) and (${table.signedBy} is null) = (${table.signedByUser} is null)`,
    ),
    /** A signer and a number are never blank: a blank one would lock the frame, signed by no one. */
    check(
      'steel_frame_signed_not_blank',
      sql`${table.signedBy} ~ '[^[:space:]]' and ${table.signedNumber} ~ '[^[:space:]]'`,
    ),
  ],
);
