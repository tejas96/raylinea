'use client';
import {
  DEFAULT_PAGE_LIMIT,
  type PriceBookActiveWire,
  type PriceBookPublish,
  type PriceBookRateKnown,
  type PriceBookRateUnread,
  type PriceBookRateWire,
  type PriceBookVersionHeadWire,
  type PriceBookVersionWire,
  priceBookRatesSplit,
} from '@raylinea/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { ApiError } from '../errors/errors';
import { type Action, useAction } from './action';
import { useRepositories } from './context';
import { readOf } from './read';
import { usePaginatedList } from './use-paginated-list';
import { useTenantId } from './use-tenant-id';

/** A version's rates as this build reads them. */
export interface RatesRead {
  /** The rates whose basis this build knows: what every screen lists. */
  readonly rates: readonly PriceBookRateKnown[];
  /**
   * The rates whose basis a later release added: left out of every list, never failing it, and
   * sent back as read by a publish, so a version written here keeps them.
   */
  readonly unread: readonly PriceBookRateUnread[];
}
export type PriceBookActive = Omit<PriceBookActiveWire, 'rates'> & RatesRead;
export type PriceBookVersion = Omit<PriceBookVersionWire, 'rates'> & RatesRead;

/** A read of the price book, its rates parted by whether this build knows their basis. */
function ratesRead<Wire extends { readonly rates: readonly PriceBookRateWire[] }>({
  rates,
  ...rest
}: Wire): Omit<Wire, 'rates'> & RatesRead {
  return { ...rest, ...priceBookRatesSplit(rates) };
}

/** The rate card in force: the newest version, or the platform default before the first. */
export function usePriceBook() {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const book = useQuery({
    queryKey: queryKeys.priceBook.active(tenantId),
    queryFn: ({ signal }) => repositories.priceBook.active(signal),
    select: ratesRead<PriceBookActiveWire>,
    enabled: tenantId !== '',
  });
  return readOf(book);
}

/** Every version, newest first, the one in force marked. */
export function usePriceBookVersions(enabled: boolean) {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  return usePaginatedList({
    queryKey: queryKeys.priceBook.versions(tenantId),
    fetchPage: (page) => repositories.priceBook.versions({ page, limit: DEFAULT_PAGE_LIMIT }),
    enabled: enabled && tenantId !== '',
  });
}

/** One version, read-only; `null` reads nothing. */
export function usePriceBookVersion(id: string | null) {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const version = useQuery({
    queryKey: queryKeys.priceBook.version(tenantId, id ?? ''),
    queryFn: ({ signal }) => repositories.priceBook.version(id ?? '', signal),
    select: ratesRead<PriceBookVersionWire>,
    enabled: id !== null && tenantId !== '',
  });
  return readOf(version);
}

/**
 * A new version is the whole rate set again; once in force, the price book is read afresh and
 * `onPublished` hears its number. The action's `failure` is the save that did not land.
 */
export function usePublishPriceBookVersion(
  onPublished: (number: number) => void,
): Action<PriceBookPublish, PriceBookVersionHeadWire> {
  const repositories = useRepositories();
  const queryClient = useQueryClient();
  const tenantId = useTenantId();
  return useAction((body: PriceBookPublish) => repositories.priceBook.publish(body), {
    onDone: async (head) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.priceBook.all(tenantId) });
      onPublished(head.number);
    },
    // Another version may be in force by now: the next one is written from that.
    onFailed: (error) => {
      if (!(error instanceof ApiError) || error.status !== 409) return;
      void queryClient.invalidateQueries({ queryKey: queryKeys.priceBook.all(tenantId) });
    },
  });
}

/**
 * Browsing the versions: whether the browser is open, the
 * list, and one opened read-only; closing forgets which.
 */
export function usePriceBookBrowse() {
  const [open, setOpen] = useState(false);
  const list = usePriceBookVersions(open);
  const [picked, setPicked] = useState<string | null>(null);
  const one = usePriceBookVersion(open ? picked : null);
  /* Stable, so a screen may hold the platform's Back with it. */
  const back = useCallback(() => setPicked(null), []);
  return {
    open,
    show: () => setOpen(true),
    list,
    picked,
    one,
    pick: setPicked,
    back,
    close() {
      setPicked(null);
      setOpen(false);
    },
  };
}

export type PriceBookBrowse = ReturnType<typeof usePriceBookBrowse>;
