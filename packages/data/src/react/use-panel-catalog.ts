'use client';
import {
  badgedSchemesOf,
  NO_PANEL_FILTER,
  type PanelFilter,
  type Read,
  type ReadFailure,
} from '@raylinea/domain';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import type { CatalogItemsAsk } from '../catalog/repository';
import { useRepositories } from './context';
import { type PanelOffered, panelOfferedOf } from './panel-kind-of';
import { companyRead } from './shell-reads';
import { usePaginatedList } from './use-paginated-list';
import { useSettled } from './use-settled';
import { useTenantId } from './use-tenant-id';

/**
 * The company's panels as the Panels step picks from them: those the customer's
 * incentive asks for first, then the preferred ones, then the rest, narrowed by the picker's filter;
 * read a page at a time, so a catalog of hundreds opens as one of ten.
 */

/** A scheme a panel may carry in this market, and how many of the catalog's panels do. */
export interface PanelMark {
  readonly scheme: string;
  /** `null` until it is counted. */
  readonly count: number | null;
}

export interface PanelCatalog {
  readonly read: Read<readonly PanelOffered[]>;
  /** How many panels the filter keeps, and how many the catalog holds; `null` until counted. */
  readonly matching: number | null;
  readonly whole: number | null;
  readonly hasMore: boolean;
  readonly loadingMore: boolean;
  readonly marks: readonly PanelMark[];
  /** The first panels with no filter on: an offer starts with one of them. */
  readonly start: Read<readonly PanelOffered[]>;
  more(): void;
}

const PAGE = 24;
/** Typing rests this long before the catalog is asked. */
const TYPED_MS = 250;

const NO_SCHEMES: readonly string[] = [];

function askOf(filter: PanelFilter, marksFirst: readonly string[], page: number): CatalogItemsAsk {
  const q = filter.q.trim();
  return {
    page,
    limit: PAGE,
    kinds: 'panel',
    sort: 'preferred',
    ...(marksFirst.length === 0 ? {} : { schemesFirst: marksFirst.join(',') }),
    ...(q === '' ? {} : { q }),
    ...(filter.wattMin === null ? {} : { wattMin: filter.wattMin }),
    ...(filter.technologies.length === 0 ? {} : { technologies: filter.technologies.join(',') }),
    ...(filter.marks.length === 0 ? {} : { schemes: filter.marks.join(',') }),
  };
}

/** One list of panels, as far as it was read. */
function usePanelList(filter: PanelFilter, marksFirst: readonly string[], enabled: boolean) {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  return usePaginatedList({
    queryKey: queryKeys.catalog.items(tenantId, { mode: 'studio', filter, marksFirst }),
    fetchPage: (page) => repositories.catalog.items(askOf(filter, marksFirst, page)),
    enabled: enabled && tenantId !== '',
    keepPreviousWhileLoading: true,
  });
}

/** The schemes the market badges a panel with, each with its count in the catalog. */
function useMarks(open: boolean): readonly PanelMark[] {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const company = useQuery(companyRead(repositories, tenantId, tenantId !== ''));
  const marketCode = company.data?.marketCode;
  const pack = useQuery({
    queryKey: queryKeys.market.pack(marketCode ?? ''),
    queryFn: ({ signal }) => repositories.market.currentPack(marketCode ?? '', signal),
    enabled: marketCode !== undefined,
  });
  const schemes = useMemo(
    () => badgedSchemesOf(pack.data?.certificationSchemes) ?? NO_SCHEMES,
    [pack.data],
  );
  const counts = useQueries({
    queries: schemes.map((scheme) => {
      const ask: CatalogItemsAsk = { page: 1, limit: 1, kinds: 'panel', schemes: scheme };
      return {
        queryKey: queryKeys.catalog.items(tenantId, { mode: 'mark', scheme }),
        queryFn: async ({ signal }: { signal: AbortSignal }) =>
          (await repositories.catalog.items(ask, signal)).totalCount,
        enabled: open && tenantId !== '',
      };
    }),
    combine: (reads) => reads.map((read) => read.data ?? null),
  });
  return useMemo(
    () => schemes.map((scheme, i) => ({ scheme, count: counts[i] ?? null })),
    [schemes, counts],
  );
}

const offeredIn = (items: Parameters<typeof panelOfferedOf>[0][]) =>
  items.flatMap((item) => panelOfferedOf(item) ?? []);

export function usePanelCatalog(input: {
  /** The Panels step is in hand: its first panels are read. */
  readonly open: boolean;
  /** The picker's filter; `null` while the picker is closed. */
  readonly filter: PanelFilter | null;
  readonly marksFirst: readonly string[];
}): PanelCatalog {
  const { open, marksFirst } = input;
  const asked = input.filter ?? NO_PANEL_FILTER;
  const q = useSettled(asked.q, TYPED_MS);
  const filter = useMemo<PanelFilter>(() => ({ ...asked, q }), [asked, q]);
  const start = usePanelList(NO_PANEL_FILTER, marksFirst, open);
  const list = usePanelList(filter, marksFirst, open && input.filter !== null);
  const marks = useMarks(open);
  const shelf = useOffered(list.read);
  const first = useOffered(start.read);
  return {
    read: shelf,
    matching: list.read.kind === 'ready' ? list.totalCount : null,
    whole: start.read.kind === 'ready' ? start.totalCount : null,
    hasMore: list.hasNextPage,
    loadingMore: list.isFetchingNextPage,
    marks,
    start: first,
    more: () => void list.fetchNextPage(),
  };
}

/** A read of catalog items as panels to pick, the same list while the items stay. */
function useOffered(
  read: Read<readonly Parameters<typeof panelOfferedOf>[0][]>,
): Read<readonly PanelOffered[]> {
  const items = read.kind === 'ready' ? read.value : null;
  const value = useMemo(() => (items === null ? null : offeredIn([...items])), [items]);
  const failure: ReadFailure | null = read.kind === 'failed' ? read.failure : null;
  if (value !== null) return { kind: 'ready', value };
  if (read.kind === 'failed' && failure !== null) return read;
  return { kind: 'loading' };
}
