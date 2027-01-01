import { describe, expect, it } from 'vitest';
import { doorView } from '../../src/auth/door-view';
import type { SessionSnapshot, SessionUser } from '../../src/auth/session';

/**
 * Which panel the sign-in door shows. The ORDER is the decision: a pending switch outranks a
 * settled session, and a settled session outranks the flow's own step — so a device changing
 * hands can never slip past the question it must ask first.
 */
const aUser: SessionUser = {
  id: 'u1',
  name: 'Asha',
  phoneE164: '+919876543210',
  interfaceLanguage: 'en',
  unitPreference: 'metric',
  tenant: null,
};

type Door = Pick<SessionSnapshot, 'status' | 'user'>;
const door = (over: Partial<Door> = {}): Door => ({
  status: 'anonymous',
  user: null,
  ...over,
});

describe('doorView', () => {
  it.each([
    [
      'a settled session outranks the step',
      door({ status: 'authenticated', user: aUser }),
      'otp',
      'done',
    ],
    [
      'authenticated with no user is not settled',
      door({ status: 'authenticated', user: null }),
      'otp',
      'code',
    ],
    ['the otp step shows the code panel', door(), 'otp', 'code'],
    ['a first Google sign-in shows the link panel', door(), 'google-link', 'google-link'],
    ['every other step shows the phone panel', door(), 'phone', 'phone'],
  ] as const)('%s', (_name, session, step, expected) => {
    expect(doorView(session, step)).toBe(expected);
  });
});
