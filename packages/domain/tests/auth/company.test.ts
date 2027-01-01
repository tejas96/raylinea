import { describe, expect, it } from 'vitest';
import { hasCompany } from '../../src/auth/company';
import type { SessionUser } from '../../src/auth/session';

/**
 * The two questions every signed-in surface asks about a person's company: may they be inside at
 * all, and where do they land. Both answer for the ABSENT person too — nobody is not inside, and
 * nobody has no home — because the caller holds `SessionUser | null` while the session settles.
 */
const person = (tenant: SessionUser['tenant']): SessionUser => ({
  id: 'u1',
  name: 'Asha',
  phoneE164: '+919876543210',
  interfaceLanguage: 'en',
  unitPreference: 'metric',
  tenant,
});

describe('hasCompany', () => {
  it.each([
    ['nobody has no company', null, false],
    ['a person without a tenant has none', person(null), false],
    ['a person with a tenant has one', person({ id: 't1', roles: ['epc_owner'] }), true],
  ] as const)('%s', (_name, user, expected) => {
    expect(hasCompany(user)).toBe(expected);
  });
});
