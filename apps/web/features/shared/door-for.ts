'use client';
import type { Me } from '@raylinea/contracts';
import { useHasLeft } from '@raylinea/data/react';

/**
 * Which page of the door a person must pass first, or `null` when they may go in. `back` is where they
 * wanted to go, and the door takes them there.
 */
function doorFor(me: Me | null, back: string): string | null {
  if (me === null) {
    return back === '/' ? '/sign-in' : `/sign-in?next=${encodeURIComponent(back)}`;
  }
  // First of all: until then the server says no more of the person than this.
  if (me.mustChoosePassword) return '/new-password';
  if (me.company !== null) return null;
  return me.companies.length > 0 ? '/choose-company' : '/new-company';
}

/** The same for whoever is here now. After their own sign-out the next person does not get this page. */
export function useDoorFor(back: string): (me: Me | null) => string | null {
  const hasLeft = useHasLeft();
  return (me) => doorFor(me, hasLeft ? '/' : back);
}

/** An asked address is read as if it stood on this site. Nobody ever opens it. */
const HERE = 'https://raylinea.invalid';

/** A browser drops a tab or a new line out of an address and reads `\\` as `/`: both hide another site. */
const HIDES_A_SITE = /[\p{Cc}\\]/u;

/**
 * **The one gate for an address that somebody else can write**, such as `next`. Only a page of this app
 * comes through, as a browser reads it; everything else is the start.
 */
export function ownAddress(asked: string | null): string {
  if (asked === null || !asked.startsWith('/') || HIDES_A_SITE.test(asked)) return '/';
  if (!URL.canParse(asked, HERE)) return '/';
  const { origin, pathname, search, hash } = new URL(asked, HERE);
  return origin === HERE && !pathname.startsWith('//') ? `${pathname}${search}${hash}` : '/';
}
