import type { GateNeed } from '@raylinea/data/react';
import { keptChange } from '@raylinea/studio/host';
import { keptAddress } from '../../lib/kept-address';

/**
 * The person this page load let inside last. From then on only a login that was LOST keeps the
 * address, and for its own person: one who signs out is leaving, and whoever signs in next in this
 * tab starts at their own home — also when Back brings the tab to a page the first person had open.
 */
let wasInside: string | null = null;

/**
 * Keeps the address this tab is on for the sign-in that follows: for `lostBy` alone when a login was
 * lost here, for whoever signs in when nobody was inside.
 */
export function keepReturnPath(lostBy: string | null): void {
  if (wasInside !== null && lostBy === null) return;
  keptAddress.keep(lostBy, `${window.location.pathname}${window.location.search}`);
}

/**
 * The address `who` was turned away from, or `null`. Only a path on this site is handed back:
 * the value is resolved as the router resolves it, and one that names another site — `//host`, or
 * the same behind a tab the browser strips or a backslash it reads as a slash — is dropped, so a
 * person who has just signed in is never sent there.
 */
export function keptReturnPath(who: string | null): string | null {
  const kept = who === null ? null : keptAddress.read(who);
  return kept !== null && isPathOnThisSite(kept) ? kept : null;
}

/**
 * The visitor stays in this group. `who` is the person inside, or at the door the one who has just
 * signed in or whose login was lost. Inside, the kept address is spent. At the door what is kept waits for
 * them; with nobody named, a person who was inside has signed out, and nothing of theirs stays.
 */
export function visitorStays(group: GateNeed, who: string | null): void {
  if (group === 'signed-in') {
    if (who === null) return;
    wasInside = who;
    keptAddress.drop();
  } else if (who === null && wasInside !== null) {
    keptAddress.drop();
    keptChange.drop(wasInside);
  }
}

function isPathOnThisSite(address: string): boolean {
  const here = window.location.origin;
  return address.startsWith('/') && new URL(address, here).origin === here;
}
