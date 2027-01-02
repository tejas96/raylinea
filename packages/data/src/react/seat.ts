'use client';
import type { Me } from '@raylinea/contracts';
import { isFromOutside, type Page, type Read, type Right } from '@raylinea/domain';
import { useMemo, useSyncExternalStore } from 'react';
import { pageReads } from '../cache/keys';
import { useRepositories, useWindowSeat } from './context';
import { useRead } from './first-read';
import { keptUnder, readOf } from './read';

/** In which company, and as which member, everything is read now. */
export interface Seat {
  readonly companyId: string;
  readonly memberId: string;
}

/** Who is signed in; `null` is a visitor. The frame of the app is drawn from this. */
export function useMe(): Read<Me | null> {
  const { auth } = useRepositories();
  const { settle } = useWindowSeat();
  const query = useRead(keptUnder(pageReads.me(), async (signal) => settle(await auth.me(signal))));
  return readOf(query);
}

const LOOK_AGAIN_MS = 60_000;
/** The first answer comes with the page, from its server: a visit renews its cookie by a call of its own. */
const FIRST_LOOK_MS = 5_000;

/**
 * Asks once a minute who the person is and what they may do, while the page is in view: who only reads makes
 * no call that would tell of a right that was given or taken.
 */
export function useWatchMe(): void {
  const { auth } = useRepositories();
  const { settle } = useWindowSeat();
  useRead({
    ...keptUnder(pageReads.me(), async (signal) => settle(await auth.me(signal))),
    refetchInterval: ({ state }) => (state.dataUpdateCount > 1 ? LOOK_AGAIN_MS : FIRST_LOOK_MS),
  });
}

/** The same as a value: nobody while it is not known yet. */
export function useKnownMe(): Me | null {
  const me = useMe();
  return me.kind === 'ready' ? me.value : null;
}

export function useSeat(): Seat | null {
  const me = useKnownMe();
  return me?.company == null || me.member === null
    ? null
    : { companyId: me.company.id, memberId: me.member.id };
}

export interface Access {
  /** Whether the person's role has the right. The server decides again on each act. */
  can(right: Right): boolean;
  /** Whether the role shows the page. */
  sees(page: Page): boolean;
  /** Whether there are teammates to see: nobody shows them to a partner from outside. */
  readonly seesTeam: boolean;
}

/** For a button or a menu line that only some roles get. Before the answer is there nothing is allowed. */
export function useAccess(): Access {
  const member = useKnownMe()?.member;
  return {
    can: (right) => member?.rights.includes(right) ?? false,
    sees: (page) => member != null && !member.hiddenPages.includes(page),
    seesTeam: member != null && !isFromOutside(member.role.preset),
  };
}

/**
 * Everything read so far is read again, save what the markets publish. One rule after every write, so
 * that each link between two records shows at once and no list of keys can forget one.
 */
export const useReread = (): (() => void) => useWindowSeat().reread;

const useSession = () => {
  const { state, subscribe } = useWindowSeat();
  return useSyncExternalStore(subscribe, state, state);
};

/** Whether nobody is signed in because the person signed out themselves, here or in another window. */
export const useHasLeft = (): boolean => useSession().hasLeft;

export interface Elsewhere {
  /** Who the session belongs to now; `null` when it ended. */
  readonly me: Me | null;
  readonly hasLeft: boolean;
  /** An act in this window was refused for it: the person must read that before the page changes. */
  readonly isRefused: boolean;
  /** Shows that person or company here too. What is open here is gone then. */
  readonly follow: () => Promise<void>;
}

/** Set while the session belongs to another person, company or nobody than this window shows. */
export function useElsewhere(): Elsewhere | null {
  const { follow } = useWindowSeat();
  const { moved, hasLeft, isRefused } = useSession();
  return useMemo(
    () => (moved === null ? null : { me: moved.me, hasLeft, isRefused, follow }),
    [moved, hasLeft, isRefused, follow],
  );
}
