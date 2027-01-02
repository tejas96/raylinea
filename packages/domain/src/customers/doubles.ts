import type { Address } from '../address/rules';

/** By what somebody is known already, the surest first. */
export const DOUBLE_REASONS = ['phone', 'email', 'address'] as const;
export type DoubleReason = (typeof DOUBLE_REASONS)[number];

/** A mail address as it is stored and compared. */
export const emailKeyOf = (email: string): string => email.trim().toLowerCase();

/** The parts that name a whole town or more: two customers of one town are no double. */
const WIDE_PARTS: readonly string[] = ['city', 'district', 'region', 'postCode', 'area', 'county'];

const NO_SIGN = /[^\p{L}\p{N}]+/gu;
const plain = (text: string) => text.normalize('NFKC').toLowerCase().replaceAll(NO_SIGN, '');

/**
 * By what two addresses are the same, however they were typed; `null` while too little of it is there to
 * tell one house from its neighbours.
 */
export function addressKeyOf(address: Address): string | null {
  const near = Object.entries(address)
    .filter(([name, value]) => !WIDE_PARTS.includes(name) && plain(value) !== '')
    .map(([, value]) => plain(value))
    .sort()
    .join('');
  const wide = plain(address.postCode ?? '') || plain(address.city ?? '');
  // A street alone holds many houses: a number says which.
  const isOneHouse = /\p{N}/u.test(near) && near.length > 3;
  return isOneHouse && wide !== '' ? `${wide} ${near}` : null;
}
