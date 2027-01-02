import type { Look, MeasurementSystem, MenuLook } from '@raylinea/domain';
import { isNotNull } from 'drizzle-orm';
import { boolean, index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { membership, role } from './team';
import { tenant } from './tenant';

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const id = () =>
  uuid('id')
    .primaryKey()
    .$defaultFn(() => uuidv7());

/** One login, whichever companies it works in. Read and written on the admin pool alone. */
export const person = pgTable(
  'person',
  {
    id: id(),
    name: text('name').notNull(),
    email: text('email'),
    phoneE164: text('phone_e164'),
    passwordHash: text('password_hash'),
    passwordChangedAt: at('password_changed_at'),
    /** The membership that chose the password; `null` once the person chose their own. */
    temporaryPasswordBy: uuid('temporary_password_by'),
    /** When the address or the number last changed: a mail proves the person only to who knew it before. */
    loginChangedAt: at('login_changed_at'),
    language: text('language').notNull(),
    look: text('look').$type<Look>().notNull(),
    menuLook: text('menu_look').$type<MenuLook>().notNull(),
    /** `null` follows the company. */
    measurementSystem: text('measurement_system').$type<MeasurementSystem>(),
    createdAt: at('created_at').notNull(),
    deleteAfter: at('delete_after'),
    deletedAt: at('deleted_at'),
  },
  (table) => [
    uniqueIndex('person_email_key').on(table.email),
    uniqueIndex('person_phone_key').on(table.phoneE164),
    index('person_delete_after_idx').on(table.deleteAfter).where(isNotNull(table.deleteAfter)),
  ],
);

export const session = pgTable(
  'session',
  {
    id: id(),
    personId: uuid('person_id')
      .notNull()
      .references(() => person.id),
    tokenHash: text('token_hash').notNull(),
    activeTenantId: uuid('active_tenant_id').references(() => tenant.id),
    /** The teammate as whom the person works now. */
    actingMembershipId: uuid('acting_membership_id').references(() => membership.id),
    /** The teammate, or the role, whose app the person looks at now. */
    lookingMembershipId: uuid('looking_membership_id').references(() => membership.id),
    lookingRoleId: uuid('looking_role_id').references(() => role.id, { onDelete: 'set null' }),
    /** They only look, as the teammate or the role: nothing can be written. */
    isLooking: boolean('is_looking').notNull().default(false),
    device: text('device').notNull(),
    address: text('address'),
    /** ISO 3166-2, or the country alone, as the edge in front of the api reads it from the address. */
    region: text('region'),
    actingEndedAt: timestamp('acting_ended_at', { withTimezone: true }),
    createdAt: at('created_at').notNull(),
    lastSeenAt: at('last_seen_at').notNull(),
    expiresAt: at('expires_at').notNull(),
  },
  (table) => [
    uniqueIndex('session_token_hash_key').on(table.tokenHash),
    index('session_person_idx').on(table.personId),
    index('session_active_tenant_idx').on(table.activeTenantId),
    index('session_expires_idx').on(table.expiresAt),
    index('session_looking_role_idx').on(table.lookingRoleId).where(isNotNull(table.lookingRoleId)),
  ],
);

export const passwordReset = pgTable(
  'password_reset',
  {
    id: id(),
    personId: uuid('person_id')
      .notNull()
      .references(() => person.id),
    tokenHash: text('token_hash').notNull(),
    createdAt: at('created_at').notNull(),
    expiresAt: at('expires_at').notNull(),
    usedAt: at('used_at'),
    /** The company whose owner or admin made it; `null` for one that went to the person's own mail. */
    madeIn: uuid('made_in'),
  },
  (table) => [
    uniqueIndex('password_reset_token_hash_key').on(table.tokenHash),
    index('password_reset_person_idx').on(table.personId),
  ],
);

/** The code that an owner keeps on paper: good for one new password, and then it is gone. */
export const recoveryCode = pgTable('recovery_code', {
  personId: uuid('person_id')
    .primaryKey()
    .references(() => person.id),
  codeHash: text('code_hash').notNull(),
  createdAt: at('created_at').notNull(),
});

export const signInAttempt = pgTable(
  'sign_in_attempt',
  {
    id: id(),
    act: text('act').notNull(),
    accountHash: text('account_hash').notNull(),
    addressHash: text('address_hash').notNull(),
    at: at('at').notNull(),
  },
  (table) => [
    index('sign_in_attempt_account_idx').on(table.act, table.accountHash, table.at),
    index('sign_in_attempt_address_idx').on(table.act, table.addressHash, table.at),
    index('sign_in_attempt_at_idx').on(table.at),
  ],
);
