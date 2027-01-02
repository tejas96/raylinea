'use client';
import type { Home, Waiting } from '@raylinea/contracts';
import { HOME_LINES_SHOWN, PUT_AWAY, type PutAway, type Read } from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import { useCompanyRead } from './company-read';
import { useRepositories, useWindowSeat } from './context';
import { useChangeProfile } from './profile';
import { useKnownMe } from './seat';

const EVERY_MS = 60_000;

/** The first page: the steps of the first days, and the first `limit` lines of the day. */
export function useHome(limit: number = HOME_LINES_SHOWN): Read<Home> {
  const { home } = useRepositories();
  return useCompanyRead(companyReads.home(limit), (signal) => home.read(limit, signal), {
    every: () => EVERY_MS,
  });
}

/** What waits behind the lines of the menu, by the page's name; `home` is the first page. */
export function useWaiting(): Read<readonly Waiting[]> {
  const { home } = useRepositories();
  return useCompanyRead(companyReads.waiting(), home.waiting, { every: () => EVERY_MS });
}

/** What the person took off the first page and the frame, and how it goes away and comes back. */
export function usePutAway() {
  const me = useKnownMe();
  const away = me?.member?.putAway ?? [];
  const { shown } = useWindowSeat();
  const change = useChangeProfile();
  const write = (names: readonly PutAway[], goes: boolean) => {
    // As it is now: a second press can come before the page is drawn with the first.
    const now: readonly string[] = shown()?.member?.putAway ?? [];
    return change.run({
      putAway: PUT_AWAY.filter((each) => (names.includes(each) ? goes : now.includes(each))),
    });
  };
  return {
    /** Not while the app is open as somebody else: the lists on the screen are theirs then. */
    mayPut: me !== null && me.actingName === null && me.looking === null,
    isAway: (name: PutAway) => away.includes(name),
    put: (...names: PutAway[]) => write(names, true),
    bring: (...names: PutAway[]) => write(names, false),
    pending: change.pending,
  };
}
