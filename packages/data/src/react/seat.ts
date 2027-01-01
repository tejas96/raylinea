'use client';
import type { Me } from '@raylinea/contracts';
import type { Page, Read, Right } from '@raylinea/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { readOf } from './read';

/** In which company, and as which member, everything is read now. */
export interface Seat {
  readonly companyId: string;
  readonly memberId: string;
}

const isMarket = ({ queryKey: [area] }: { readonly queryKey: readonly unknown[] }) =>
  area === queryKeys.markets()[0];

/** Who is signed in; `null` is a visitor. The frame of the app is drawn from this. */
export function useMe(): Read<Me | null> {
  const { auth } = useRepositories();
  const query = useQuery({ queryKey: queryKeys.me(), queryFn: ({ signal }) => auth.me(signal) });
  return readOf(query);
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
}

/** For a button or a menu line that only some roles get. Before the answer is there nothing is allowed. */
export function useAccess(): Access {
  const member = useKnownMe()?.member;
  return {
    can: (right) => member?.rights.includes(right) ?? false,
    sees: (page) => member != null && !member.hiddenPages.includes(page),
  };
}

/**
 * Everything read so far is read again, save what the markets publish. One rule after every write, so
 * that each link between two records shows at once and no list of keys can forget one.
 */
export function useReread(): () => void {
  const client = useQueryClient();
  return useCallback(
    () => void client.invalidateQueries({ predicate: (query) => !isMarket(query) }),
    [client],
  );
}

/** Takes the answer `Me` of a write over at once. */
export function useTakeMe(): (me: Me) => void {
  const client = useQueryClient();
  return useCallback((me: Me) => client.setQueryData(queryKeys.me(), me), [client]);
}

/** Somebody else, another company or nobody: what was read before is dropped, never shown again. */
export function useEnter(): (me: Me | null) => void {
  const client = useQueryClient();
  return useCallback(
    (me: Me | null) => {
      const [meKey] = queryKeys.me();
      client.removeQueries({
        predicate: (query) => !isMarket(query) && query.queryKey[0] !== meKey,
      });
      client.setQueryData(queryKeys.me(), me);
    },
    [client],
  );
}
