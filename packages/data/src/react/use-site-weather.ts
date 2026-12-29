'use client';
import type { SiteWeatherWire } from '@raylinea/contracts';
import { type CodeWindRange, codeWindOf, type Read } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { askedAgainOf, useRead } from './read';
import { type SiteStands, siteStandsKey, useSiteAsks } from './site-stands';
import { useTenantId } from './use-tenant-id';

/**
 * The weather at the design's site, asked as the Panels or the Structure step is taken in
 * hand: neither step waits for it. While the server says it is still asking outside sources, the page asks
 * again after these many milliseconds while a step wants it, the last one again and again, and stops after `ASKING_FOR_MS`
 * with what it has: each fact still missing then reads as not known. An ask again that fails meanwhile
 * keeps every fact already read, and is said as failed, with *Try again*, never as not known. An ask
 * out again — *Try again*, or the next ask while the server is still asking — reads as asking at once.
 */
const ASKED_AGAIN_MS = [5_000, 15_000, 30_000] as const;
const ASKING_FOR_MS = 180_000;

const waitOf = (asks: number): number =>
  ASKED_AGAIN_MS[Math.min(asks, ASKED_AGAIN_MS.length - 1)] as number;
const waitedOf = (asks: number): number =>
  Array.from({ length: asks }, (_, i) => waitOf(i)).reduce((sum, ms) => sum + ms, 0);

/** The code's wind of the place; `null` where it is not known here (no district, no code). */
function codeWindIn(weather: SiteWeatherWire | null): CodeWindRange | null {
  const fact = weather?.facts.find((each) => each.key === 'code_wind');
  if (fact?.key !== 'code_wind' || fact.value === null || !('bands' in fact.value)) return null;
  return codeWindOf(fact.value.bands);
}

/** The site's weather as the Structure step reads it. */
export interface SiteWeatherRead {
  readonly codeWind: CodeWindRange | null;
  /**
   * The answer. Its `asking` turns false once the page stops asking, so a fact still missing then is
   * not known rather than coming — unless the last ask again failed (`failed`): then it stays asking,
   * and a fact still missing reads as not read yet. Failed only while nothing was read: an ask again
   * that fails keeps what the asks before read.
   */
  readonly read: Read<SiteWeatherWire>;
  /**
   * The last ask failed — the first, or an ask again while the server was still asking: *Try again*,
   * which asks again from the start; `null` while none did, and while an ask is out again.
   */
  readonly failed: (() => void) | null;
}

export function useSiteWeather(
  designId: string,
  wanted: boolean,
  /** The design's site; `null` until the design is read. */
  site: SiteStands | null,
): SiteWeatherRead {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const [asks, setAsks] = useSiteAsks(site);
  const query = useQuery({
    queryKey: [...queryKeys.studio.design(tenantId, designId), 'weather', ...siteStandsKey(site)],
    queryFn: ({ signal }) => repositories.studio.weather(designId, signal),
    enabled: tenantId !== '' && wanted && site !== null,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const { refetch } = query;
  const read = useRead(query);
  const value = read.kind === 'ready' ? read.value : null;
  const stillAsking = value?.asking === true && waitedOf(asks) < ASKING_FOR_MS;
  const lastAsk = askedAgainOf(query);
  // The last ask again failed while the server was still asking, and none is out now: it says failed,
  // with *Try again*, never "not known", and what was read stays. An ask out again reads as asking.
  const askFailed = value?.asking === true && lastAsk === 'failed';
  // Each ask arms the next, so the count keys the timer: past the third ask the wait stays the same.
  useEffect(() => {
    if (!wanted || !stillAsking) return;
    const timer = setTimeout(() => {
      setAsks((done) => done + 1);
      void refetch();
    }, waitOf(asks));
    return () => clearTimeout(timer);
  }, [wanted, stillAsking, asks, refetch, setAsks]);
  const again = useCallback(() => {
    setAsks(() => 0);
    void refetch();
  }, [refetch, setAsks]);
  const weather = useMemo((): Read<SiteWeatherWire> => {
    if (read.kind === 'failed') return { ...read, retry: again };
    // An ask still out, or one that failed, leaves the answer asking: a fact it still lacks is coming
    // or was not read, never not known — the last ask's own answer decides that.
    if (value === null || lastAsk !== 'in' || value.asking === stillAsking) return read;
    return { kind: 'ready', value: { ...value, asking: false } };
  }, [read, value, lastAsk, stillAsking, again]);
  const failed = read.kind === 'failed' || askFailed ? again : null;
  const codeWindNow = codeWindIn(value);
  const [lowKmh, highKmh] = [codeWindNow?.lowKmh, codeWindNow?.highKmh];
  // biome-ignore lint/correctness/useExhaustiveDependencies: the two speeds are the range's whole data
  const codeWind = useMemo(() => codeWindNow, [lowKmh, highKmh]);
  return useMemo(() => ({ codeWind, read: weather, failed }), [codeWind, weather, failed]);
}
