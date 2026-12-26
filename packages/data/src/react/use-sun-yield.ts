'use client';
import type { SunYield } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { failedBefore, pausedWithNoValue, useRead } from './read';
import { type SiteStands, siteStandsKey, useSiteAsks } from './site-stands';
import { useTenantId } from './use-tenant-id';

/**
 * The year of 1 kWp at the design's site: asked when the first roof stands, so the
 * answer is there before a person reaches the panels. A place asked for the first time is still being
 * worked out: it is asked again after these many milliseconds, one after the other, then no more.
 */
const ASKED_AGAIN_MS = [5_000, 10_000, 15_000, 30_000] as const;

export interface SunYieldRead {
  /** `null` until the first answer. */
  readonly value: SunYield | null;
  /** More may still come: the first answer, or the rest of a place's planes. */
  readonly coming: boolean;
  /** No answer at all yet, good or bad, and one is out: the one wait a layout takes. */
  readonly first: boolean;
  /** There is no answer, and none comes by itself: the device is offline, or the server did not answer. */
  readonly stuck:
    | { readonly kind: 'offline' }
    | { readonly kind: 'failed'; readonly retry: () => void }
    | null;
}

export function useSunYield(
  designId: string,
  wanted: boolean,
  /** The design's site; `null` until the design is read. */
  site: SiteStands | null,
): SunYieldRead {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const [asks, setAsks] = useSiteAsks(site);
  const query = useQuery({
    queryKey: [...queryKeys.studio.design(tenantId, designId), 'sun-yield', ...siteStandsKey(site)],
    queryFn: ({ signal }) => repositories.studio.sunYield(designId, signal),
    enabled: tenantId !== '' && wanted && site !== null,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const { refetch } = query;
  const read = useRead(query);
  const value = read.kind === 'ready' ? read.value : null;
  const failed = read.kind === 'failed';
  const wait = value?.asking === true || failed ? ASKED_AGAIN_MS[asks] : undefined;
  useEffect(() => {
    if (wait === undefined) return;
    const timer = setTimeout(() => {
      setAsks((done) => done + 1);
      void refetch();
    }, wait);
    return () => clearTimeout(timer);
  }, [wait, refetch, setAsks]);
  const coming = wanted && (read.kind === 'loading' || wait !== undefined);
  // Nothing has answered yet, nor failed: a layout waits for this alone, never for a retry.
  // The same answer while nothing in it changes: what is worked out from it is worked out once.
  const offline = wanted && pausedWithNoValue(query);
  const first = wanted && read.kind === 'loading' && !failedBefore(query) && !offline;
  // The server is still asking, and is asked no more: that is no answer, never a place with no sun.
  const askedOut = value?.asking === true && value.kwhPerKwp === null;
  const stuck = useMemo((): SunYieldRead['stuck'] => {
    if (offline) return { kind: 'offline' };
    if (coming || !(failed || askedOut)) return null;
    const retry = () => {
      setAsks(() => 0);
      void refetch();
    };
    return { kind: 'failed', retry };
  }, [offline, failed, askedOut, coming, refetch, setAsks]);
  return useMemo(() => ({ value, coming, first, stuck }), [value, coming, first, stuck]);
}
