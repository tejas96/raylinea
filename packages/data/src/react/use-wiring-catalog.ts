'use client';
import type { ResolvedCatalogItemWire } from '@raylinea/contracts';
import type { CatalogBattery, CatalogOptimiser, ComponentKind, Read } from '@raylinea/domain';
import { useEffect, useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import {
  batteryOfferedOf,
  type InverterOffered,
  inverterOfferedOf,
  optimiserOfferedOf,
} from './inverter-kind-of';
import { usePaginatedList } from './use-paginated-list';
import { useTenantId } from './use-tenant-id';

/** The api's largest page: the maker weighs every inverter of the company, so all of them are read. */
const PAGE = 100;

/** Every item of some kinds of the company's catalog, the preferred first; ready once the last page is in. */
function useCatalogOf<Offered>(
  wanted: boolean,
  kinds: readonly ComponentKind[],
  read: (item: ResolvedCatalogItemWire) => Offered | null,
): Read<readonly Offered[]> {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const list = usePaginatedList({
    queryKey: queryKeys.catalog.items(tenantId, { mode: `studio_${kinds.join('_')}` }),
    fetchPage: (page) =>
      repositories.catalog.items({
        ...{ page, limit: PAGE, kinds: kinds.join(','), sort: 'preferred' },
      }),
    enabled: wanted && tenantId !== '',
  });
  const { read: items, hasNextPage, isFetchingNextPage, fetchNextPage } = list;
  const more = items.kind === 'ready' && hasNextPage;
  useEffect(() => {
    if (more && !isFetchingNextPage) void fetchNextPage();
  }, [more, isFetchingNextPage, fetchNextPage]);
  const all = items.kind === 'ready' ? items.value : null;
  const value = useMemo(() => all?.flatMap((item) => read(item) ?? []), [all, read]);
  if (items.kind === 'failed') return items;
  return value === undefined || more ? { kind: 'loading' } : { kind: 'ready', value };
}

const INVERTERS: readonly ComponentKind[] = ['inverter', 'micro_inverter'];
const BATTERIES: readonly ComponentKind[] = ['battery'];
const OPTIMISERS: readonly ComponentKind[] = ['optimiser'];

/** Every inverter of the catalog, the small ones with them (`T-M05-006`). */
export const useWiringInverters = (wanted: boolean): Read<readonly InverterOffered[]> =>
  useCatalogOf(wanted, INVERTERS, inverterOfferedOf);

export const useWiringBatteries = (wanted: boolean): Read<readonly CatalogBattery[]> =>
  useCatalogOf(wanted, BATTERIES, batteryOfferedOf);

export const useWiringOptimisers = (wanted: boolean): Read<readonly CatalogOptimiser[]> =>
  useCatalogOf(wanted, OPTIMISERS, optimiserOfferedOf);
