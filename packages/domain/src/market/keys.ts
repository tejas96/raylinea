/**
 * The pack's keys, the suite-wide interface. A module that needs a market fact names the key that
 * supplies it and reads it off the pack. It never names a market's own terms, and it never holds the
 * fact as a module-level constant.
 *
 * Spelled as the pack's property names (`pack.messaging`). Internal identifiers, never user-facing copy.
 */
export const PACK_KEYS = ['tax', 'messaging', 'formats'] as const;

export type PackKey = (typeof PACK_KEYS)[number];

export type TenantReadableKey = Exclude<PackKey, 'messaging'>;

/**
 * What a tenant-facing read serves: every key but the platform's own messages. Derived from
 * `PACK_KEYS`, so the contract, the read and the projection share one list and a new key is served
 * the day it is authored.
 */
export const TENANT_READABLE_KEYS: readonly TenantReadableKey[] = PACK_KEYS.filter(
  (key): key is TenantReadableKey => key !== 'messaging',
);
