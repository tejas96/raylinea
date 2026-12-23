import { describe, expect, it } from 'vitest';
import type { SessionSnapshot, SessionUser } from '../../src/auth/session';
import { CHECKING, canRenew, SIGNED_OUT, sessionAfter } from '../../src/auth/session-transitions';

const TENANT_ID = '8f0c2d1e-0000-4000-8000-000000000001';
const priya: SessionUser = {
  id: '8f0c2d1e-0000-4000-8000-0000000000a1',
  name: 'Priya Kulkarni',
  phoneE164: '+919876543210',
  interfaceLanguage: 'en',
  unitPreference: 'metric',
  studioHelpersOff: [],
  tenant: { id: TENANT_ID, roles: ['sales_executive'] },
};
const signedIn: SessionSnapshot = sessionAfter(CHECKING, {
  kind: 'signed-in',
  user: priya,
  restored: true,
});
const removed = sessionAfter(signedIn, { kind: 'lost', loss: 'access-removed' });
const removedAtBoot = sessionAfter(CHECKING, { kind: 'lost', loss: 'access-removed' });

describe('sessionAfter — why a session ended, and what the device keeps of it (S1.wrong.4)', () => {
  it('holds a signed-in person whose access was removed, with the reason', () => {
    expect(removed).toEqual({ ...signedIn, ended: { tenantId: TENANT_ID } });
    expect(sessionAfter(removed, { kind: 'signed-out' })).toEqual(SIGNED_OUT);
  });

  it('opens the door for every other loss of a signed-in session, with no reason held', () => {
    expect(sessionAfter(signedIn, { kind: 'lost', loss: 'signed-out' })).toEqual(SIGNED_OUT);
  });

  it.each([
    { loss: 'access-removed', ended: { tenantId: null } },
    { loss: 'signed-out', ended: null },
  ] as const)('moves a boot check that finds the session $loss to the door', ({ loss, ended }) => {
    expect(sessionAfter(CHECKING, { kind: 'lost', loss })).toEqual({ ...SIGNED_OUT, ended });
  });

  it('keeps an ending found at boot when the boot check fails after it', () => {
    expect(sessionAfter(removedAtBoot, { kind: 'boot-failed' })).toBe(removedAtBoot);
  });

  it('holds a boot check that got no answer, or a server failure, signed in and unreachable', () => {
    expect(sessionAfter(CHECKING, { kind: 'boot-failed' })).toEqual({
      ...CHECKING,
      unreachable: true,
    });
  });

  it('answers a retry that got no answer again with the same snapshot, still unreachable', () => {
    const unreachable = sessionAfter(CHECKING, { kind: 'boot-failed' });
    expect(sessionAfter(unreachable, { kind: 'boot-failed' })).toBe(unreachable);
  });

  it('leaves unreachable behind once a retried boot check is answered', () => {
    const unreachable = sessionAfter(CHECKING, { kind: 'boot-failed' });
    expect(sessionAfter(unreachable, { kind: 'boot-signed-out' })).toEqual(SIGNED_OUT);
    const back = sessionAfter(unreachable, { kind: 'signed-in', user: priya, restored: true });
    expect(back).toEqual(signedIn);
  });

  it('drops a setup step put off for the session at the next sign-in and at a sign-out', () => {
    const putOff: SessionSnapshot = { ...signedIn, setupPutOff: ['what_you_sell'] };
    const again = sessionAfter(putOff, { kind: 'signed-in', user: priya, restored: false });
    expect(again.setupPutOff).toEqual([]);
    expect(sessionAfter(putOff, { kind: 'signed-out' }).setupPutOff).toEqual([]);
  });

  it('drops every refused preference save at the next sign-in and at a sign-out, and keeps them on a re-read', () => {
    const refused: SessionSnapshot = { ...signedIn, refusedPreferences: ['language', 'units'] };
    expect(
      sessionAfter(refused, { kind: 'signed-in', user: priya, restored: false }).refusedPreferences,
    ).toEqual([]);
    expect(sessionAfter(refused, { kind: 'signed-out' }).refusedPreferences).toEqual([]);
    expect(sessionAfter(refused, { kind: 'reread', user: priya }).refusedPreferences).toEqual([
      'language',
      'units',
    ]);
  });

  it('takes a re-read person in place, keeping the home chosen and the steps put off', () => {
    const held: SessionSnapshot = {
      ...signedIn,
      chosenHome: 'sales_executive',
      setupPutOff: ['what_you_sell'],
    };
    const fewer: SessionUser = { ...priya, tenant: { id: TENANT_ID, roles: ['finance'] } };
    expect(sessionAfter(held, { kind: 'reread', user: fewer })).toEqual({ ...held, user: fewer });
  });

  it.each([
    ['at the door', SIGNED_OUT],
    ['still checking', CHECKING],
    ['held after a removal', removed],
  ])('ignores a re-read person %s', (_, current) => {
    expect(sessionAfter(current, { kind: 'reread', user: priya })).toBe(current);
  });

  it('a re-read of another user changes nothing: an answer sent under the cookies of the person before', () => {
    const someoneElse: SessionUser = { ...priya, id: '00000000-0000-4000-8000-0000000000ff' };
    expect(sessionAfter(signedIn, { kind: 'reread', user: someoneElse })).toBe(signedIn);
  });

  it('sends a boot check that found no credential to the door', () => {
    expect(sessionAfter(CHECKING, { kind: 'boot-signed-out' })).toEqual(SIGNED_OUT);
  });

  it('keeps an ending found at boot when the boot check then finds no credential', () => {
    expect(sessionAfter(removedAtBoot, { kind: 'boot-signed-out' })).toBe(removedAtBoot);
  });

  it.each([
    {
      from: removed,
      loss: 'signed-out',
      why: 'a signed-out refresh after the removal cleared the cookies',
    },
    { from: removed, loss: 'access-removed', why: 'the same removal twice' },
    { from: removedAtBoot, loss: 'signed-out', why: 'a signed-out loss after one found at boot' },
    { from: SIGNED_OUT, loss: 'access-removed', why: 'a late removal once signed out' },
  ] as const)('answers a loss that changes nothing with the same snapshot', ({ from, loss }) => {
    expect(sessionAfter(from, { kind: 'lost', loss })).toBe(from);
  });

  it.each([
    { from: removed, why: 'after a removal while signed in' },
    { from: removedAtBoot, why: 'after a removal found at boot' },
  ])('clears the ending on a sign-in and on a sign-out', ({ from }) => {
    const back = sessionAfter(from, { kind: 'signed-in', user: priya, restored: false });
    expect(back.ended).toBeNull();
    expect(back.status).toBe('authenticated');
    expect(sessionAfter(from, { kind: 'signed-out' }).ended).toBeNull();
  });
});

describe('canRenew — a refresh is posted only for a session that could still be held', () => {
  it.each([
    {
      snapshot: CHECKING,
      renews: true,
      why: 'the boot check — a lapsed token comes back this way',
    },
    { snapshot: signedIn, renews: true, why: 'signed in' },
    {
      snapshot: sessionAfter(CHECKING, { kind: 'boot-failed' }),
      renews: true,
      why: 'a boot check that got no answer — the retry may need a fresh token',
    },
    { snapshot: removed, renews: false, why: 'access removed while signed in' },
    { snapshot: removedAtBoot, renews: false, why: 'ended at boot' },
    { snapshot: SIGNED_OUT, renews: false, why: 'signed out' },
  ])('renews only a session that could still be held', ({ snapshot, renews }) => {
    expect(canRenew(snapshot)).toBe(renews);
  });
});
