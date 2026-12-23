import { HttpStatus } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SESSION_COOKIE } from '../../src/common/auth/cookies';
import { skipWithoutDatabase } from '../support/fixture';
import { bootHttp, type Http } from '../support/http';

/**
 * The boot check, on the WIRE: a visitor carrying no credential is answered "signed out"
 * with a 200, so a signed-out page logs no error; a credential that did not work is still a 401,
 * because it is worth one refresh; a live session answers its projection.
 */

const PATH = '/auth/session';

interface Answer {
  readonly signedIn?: boolean;
  readonly actor?: { readonly userId: string; readonly unitPreference: string };
  readonly error?: { readonly code: string };
}

const skip = skipWithoutDatabase(
  'SESSION-CHECK WIRE PROOF',
  'The signed-out boot check is UNPROVEN on the wire in this run.',
);

describe.skipIf(skip)('the boot check, over HTTP', () => {
  let http: Http;

  beforeAll(async () => {
    http = await bootHttp();
  });

  afterAll(async () => {
    await http?.close();
  });

  it('a visitor with no credential is answered signed out, with a 200', async () => {
    const reply = await http.callAnonymously<Answer>('GET', PATH);
    expect(reply.status).toBe(HttpStatus.OK);
    expect(reply.body).toEqual({ signedIn: false });
  });

  it('a credential that does not work is still a 401', async () => {
    const reply = await http.callAnonymously<Answer>('GET', PATH, undefined, {
      cookie: `${SESSION_COOKIE}=not-a-session`,
    });
    expect(reply.status).toBe(HttpStatus.UNAUTHORIZED);
  });

  it('a live session answers its projection', async () => {
    const signedIn = await http.signIn();
    const reply = await http.call<Answer>('GET', PATH);
    expect(reply.status).toBe(HttpStatus.OK);
    // The development number is shared: its saved choices are what the last run or QA visit left,
    // so the boot check answers what the sign-in answered, never a value fixed here. Its name is
    // left out: another file's signup may rename it between the two calls.
    expect(reply.body.actor).toEqual({ ...signedIn.actor, displayName: expect.any(String) });
  });

  it('a unit the person saved is the one the session answers', async () => {
    const found = (await http.signIn()).actor.unitPreference;
    const other = found === 'imperial' ? 'metric' : 'imperial';
    try {
      const saved = await http.call('PATCH', '/users/me', { unitPreference: other });
      expect(saved.status).toBe(HttpStatus.OK);
      const reply = await http.call<Answer>('GET', PATH);
      expect(reply.body.actor?.unitPreference).toBe(other);
    } finally {
      // The development number is shared: it is left on the unit it was found on.
      await http.call('PATCH', '/users/me', { unitPreference: found });
    }
  });
});
