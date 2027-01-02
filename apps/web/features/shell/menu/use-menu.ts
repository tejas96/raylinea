'use client';
import { useAccess, useWaiting } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import type { SideMenuGroup, SideMenuItem } from '@raylinea/ui';
import { usePathname } from 'next/navigation';
import {
  type MenuEntry,
  makeEntries,
  menuFoot,
  menuGroups,
  ownPages,
  settingsPages,
} from './entries';

/** `/` holds every address, and only its own page is meant. */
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
  const { can, sees, seesTeam } = useAccess();
  const waiting = useWaiting();
  const isFor = ({ page, right = [], isForTeam }: MenuEntry) => {
    const rights = [right].flat();
    if (isForTeam === true && !seesTeam) return false;
    return (page === undefined || sees(page)) && (rights.length === 0 || rights.some(can));
  };
  const waitingOf = ({ waiting: place }: MenuEntry): SideMenuItem['waiting'] => {
    if (place === undefined || waiting.kind !== 'ready') return undefined;
    const count = waiting.value.find((each) => each.place === place)?.count ?? 0;
    return count === 0 ? undefined : { count, said: t('menu.waiting', { count }) };
  };
  const itemOf = (entry: MenuEntry): SideMenuItem => ({
    key: entry.key,
    label: entry.label(t),
    glyph: entry.glyph,
    href: entry.href,
    waiting: waitingOf(entry),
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
    pages: [...inMenu, ...settingsPages.filter(isFor), ...ownPages],
  };
}
