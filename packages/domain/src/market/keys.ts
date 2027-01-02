/**
 * The pack's keys, the suite-wide interface. A module that needs a market fact names the key that
 * supplies it and reads it off the pack. It never names a market's own terms, and it never holds the
 * fact as a module-level constant.
 *
 * Every key is served to the company it concerns, so the contract and the read share this one list
 * and a new key is served the day it is authored. Internal identifiers, never user-facing copy.
 */
export const PACK_KEYS = [
  'tax',
  'formats',
  'address',
  'identity',
  'terms',
  'channels',
  'energy',
  'privacy',
  'payments',
  'company',
  'countries',
  'sources',
] as const;

export type PackKey = (typeof PACK_KEYS)[number];
