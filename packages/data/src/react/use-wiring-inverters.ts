'use client';
import type { Read } from '@raylinea/domain';
import { useEffect, useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { type InverterOffered, inverterOfferedOf } from './inverter-kind-of';
import { usePaginatedList } from './use-paginated-list';
import { useTenantId } from './use-tenant-id';

/** The api's largest page: the maker weighs every inverter of the company, so all of them are read. */
const PAGE = 100;

/** Every inverter of the company's catalog, the preferred first; ready once the last page is in (`T-M05-006`). */
export function useWiringInverters(wanted: boolean): Read<readonly InverterOffered[]> {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const list = usePaginatedList({
    queryKey: queryKeys.catalog.items(tenantId, { mode: 'studio_inverters' }),
    fetchPage: (page) =>
      repositories.catalog.items({ page, limit: PAGE, kinds: 'inverter', sort: 'preferred' }),
    enabled: wanted && tenantId !== '',
  });
  const { read, hasNextPage, isFetchingNextPage, fetchNextPage } = list;
  const more = read.kind === 'ready' && hasNextPage;
  useEffect(() => {
    if (more && !isFetchingNextPage) void fetchNextPage();
  }, [more, isFetchingNextPage, fetchNextPage]);
  const items = read.kind === 'ready' ? read.value : null;
  const value = useMemo(() => items?.flatMap((item) => inverterOfferedOf(item) ?? []), [items]);
  if (read.kind === 'failed') return read;
  return value === undefined || more ? { kind: 'loading' } : { kind: 'ready', value };
}
