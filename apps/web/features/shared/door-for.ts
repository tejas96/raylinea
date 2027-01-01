import type { Me } from '@raylinea/contracts';

/**
 * Which page of the door a person must pass first, or `null` when they may go in. `back` is where they
 * wanted to go, and the door takes them there.
 */
export function doorFor(me: Me | null, back: string): string | null {
  if (me === null) {
    return back === '/' ? '/sign-in' : `/sign-in?next=${encodeURIComponent(back)}`;
  }
  // First of all: until then the server says no more of the person than this.
  if (me.mustChoosePassword) return '/new-password';
  if (me.company !== null) return null;
  return me.companies.length > 0 ? '/choose-company' : '/new-company';
}

/** Only a page of this app: an address with another site in it goes to the start. */
export function ownAddress(asked: string | null): string {
  return asked !== null && /^\/(?![/\\])/.test(asked) ? asked : '/';
}
