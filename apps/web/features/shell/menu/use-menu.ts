'use client';
import { useAccess } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import type { SideMenuGroup, SideMenuItem } from '@raylinea/ui';
import { usePathname } from 'next/navigation';
import { type MenuEntry, makeEntries, menuFoot, menuGroups, ownPages } from './entries';

const isUnder = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** The line of the page in view: the longest address that holds it, so `/leads/42` lights "Leads". */
function currentOf(pathname: string, entries: readonly MenuEntry[]): string | null {
  const holding = entries.filter(({ href }) => isUnder(pathname, href));
  const [first] = [...holding].sort((one, other) => other.href.length - one.href.length);
  return first?.key ?? null;
}

export interface Menu {
  readonly groups: readonly SideMenuGroup[];
  readonly foot: readonly SideMenuItem[];
  readonly current: string | null;
  /** Everything this person may make, and every page they may open: for "New" and the search. */
  readonly make: readonly MenuEntry[];
  readonly pages: readonly MenuEntry[];
}

/** The menu of this person: only pages that exist and that their role shows. */
export function useMenu(): Menu {
  const t = useT();
  const pathname = usePathname();
  const { can, sees } = useAccess();
  const isFor = ({ page, right }: MenuEntry) =>
    (page === undefined || sees(page)) && (right === undefined || can(right));
  const itemOf = ({ key, label, glyph, href }: MenuEntry): SideMenuItem => ({
    key,
    label: label(t),
    glyph,
    href,
  });
  const groups = menuGroups
    .map((group) => ({ ...group, entries: group.entries.filter(isFor) }))
    .filter(({ entries }) => entries.length > 0);
  const foot = menuFoot.filter(isFor);
  const inMenu = [...groups.flatMap(({ entries }) => entries), ...foot];
  return {
    groups: groups.map(({ key, label, entries }) => ({
      key,
      label: label?.(t),
      items: entries.map(itemOf),
    })),
    foot: foot.map(itemOf),
    current: currentOf(pathname, inMenu),
    make: makeEntries.filter(isFor),
    pages: [...inMenu, ...ownPages],
  };
}
