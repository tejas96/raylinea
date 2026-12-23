'use client';
import type { SteelCostWire } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { useRead } from './read';
import type { SteelPrice } from './steel-views-view';
import { useConnection } from './use-connection';
import { useTenantId } from './use-tenant-id';

/** Kilos asked are rounded to this, so a gram's change of the steel asks no new price. */
const KG_STEP = 1;

/** The price as Parts says it, from the server's answer for `kg`. */
function priceOf(read: Read<SteelCostWire>, online: boolean, kg: number | null): SteelPrice {
  if (!online) return { kind: 'offline', retry: null };
  // No answer came back — the api out of reach on a working connection, or too late: no connection,
  // as the save line says it, with *Try again*, since nothing asks again by itself then. The server
  // refusing, an answer that could not be read (a proxy's page, a shape a later release sends), or the
  // person leaving, is a price that could not be got: asking again would not mend it.
  if (read.kind === 'failed') {
    const got = ['refused', 'cancelled', 'unreadable_answer'].includes(read.failure);
    return { kind: got ? 'failed' : 'offline', retry: read.retry };
  }
  if (read.kind !== 'ready' || kg === null) return { kind: 'asking' };
  const { value } = read;
  const amount = value.ratePerKg === null ? undefined : value.amounts[0];
  return value.ratePerKg === null || amount === undefined
    ? { kind: 'no_rate' }
    : { kind: 'priced', amount, ratePerKg: value.ratePerKg, kg };
}

/**
 * The price of the steel's whole bars: asked of the server, which alone computes money,
 * and only for a reader with the catalog's price right — without it nothing is asked and
 * there is no price (`null`). With no connection every count stands and the price says so, never an
 * old one; a price is never kept, as the price book may change any time.
 */
export function useSteelCost(
  designId: string,
  /** The kilos of whole bars to buy; `null` while the parts are not made. */
  kg: number | null,
  allowed: boolean,
): SteelPrice | null {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const { online } = useConnection();
  const asked = kg === null ? null : Math.max(0, Math.round(kg / KG_STEP) * KG_STEP);
  const query = useQuery({
    queryKey: [...queryKeys.studio.design(tenantId, designId), 'steel-cost', asked],
    queryFn: ({ signal }) => repositories.studio.steelCost(designId, [asked ?? 0], signal),
    enabled: allowed && tenantId !== '' && asked !== null && online,
    staleTime: 0,
    gcTime: 0,
  });
  const read = useRead(query);
  return useMemo(
    () => (allowed ? priceOf(read, online, asked) : null),
    [allowed, read, online, asked],
  );
}
