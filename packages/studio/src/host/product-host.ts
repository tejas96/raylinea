'use client';
import {
  FRAME_BRIDGE_VERSION,
  type FrameTokenNeeded,
  frameLendSchema,
  readSiteMapMessage,
  studioClaimsSchema,
} from '@raylinea/contracts';
import type { BorrowedToken, Lent } from '@raylinea/data';
import { lentBy } from './lent-token';
import { inPhoneWebView, tokenFromPhone } from './web-view-host';

/** Under the ten seconds of a call, so a silent product reads as a lost line and not as a slow server. */
const LEND_WAIT_MS = 8_000;

/** The address of the website that shows this page in its frame; `null` when none does. */
function productAround(): string | null {
  if (window.parent === window) return null;
  const nearest = window.location.ancestorOrigins?.[0];
  if (nearest !== undefined) return nearest;
  // A browser without that list says who opened the page in the frame.
  return document.referrer === '' ? null : new URL(document.referrer).origin;
}

/** Whom a token names, read and not checked: the server does that. `null` for a text that is no token. */
function personOf(token: string): string | null {
  const [, body = ''] = token.split('.');
  try {
    const claims = JSON.parse(atob(body.replaceAll('-', '+').replaceAll('_', '/')));
    const { sub, tenantId } = studioClaimsSchema.parse(claims);
    return `${tenantId}/${sub}`;
  } catch {
    return null;
  }
}

/**
 * A page is one person's. Where the product lends it another person's token, its person is gone: the page
 * ends, and nothing they left unsaved is sent in the other's name.
 */
function onePerson(): (lent: Lent) => Lent {
  let person: string | null | undefined;
  return (lent) => {
    if (lent.kind !== 'token') return lent;
    const named = personOf(lent.token);
    person ??= named;
    return named === person ? lent : { kind: 'signed-out' };
  };
}

/**
 * The sign-in a product lends this page. The browser already refused every website that no product
 * named (`frame-ancestors`); the page asks the one around it at its exact address, and hears nobody else.
 */
function tokenFromProduct(product: string): BorrowedToken {
  const ofThisPerson = onePerson();
  const ask: FrameTokenNeeded = { v: FRAME_BRIDGE_VERSION, kind: 'token-needed' };
  return lentBy({
    ask: () => window.parent.postMessage(ask, product),
    hear: (onLent) =>
      window.addEventListener('message', ({ source, origin, data }: MessageEvent) => {
        if (source !== window.parent || origin !== product) return;
        const answer = readSiteMapMessage(frameLendSchema, data);
        if (answer === null) return;
        onLent(ofThisPerson(answer.kind === 'token' ? answer : { kind: answer.why }));
      }),
    waitMs: LEND_WAIT_MS,
    silence: { kind: 'not-now' },
  });
}

const signedOut = () => Promise.resolve({ kind: 'signed-out' } as const);
/** The page stands alone: a copied address, or a new tab. */
const NOBODY: BorrowedToken = { current: signedOut, renew: signedOut };

/** The sign-in of whoever shows this page: a product, else a phone app, else nobody. */
export function tokenFromAround(): BorrowedToken {
  const product = typeof window === 'undefined' ? null : productAround();
  if (product !== null) return tokenFromProduct(product);
  return inPhoneWebView() ? tokenFromPhone() : NOBODY;
}
