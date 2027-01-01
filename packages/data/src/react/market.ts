'use client';
import type { Market } from '@raylinea/contracts';
import {
  type MarketPack,
  MEASUREMENT_SYSTEMS,
  type MeasurementSystem,
  packOnTenantTime,
  type Read,
  zoneName,
} from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { readOf } from './read';
import { useKnownMe } from './seat';

/** A published pack changes a few times a year. */
const PACK_STALE_MS = 3_600_000;
const NO_MARKETS: readonly Market[] = [];

/** The countries a company can be opened in. */
export function useMarkets(): Read<readonly Market[]> {
  const { market } = useRepositories();
  const query = useQuery({
    queryKey: queryKeys.markets(),
    queryFn: ({ signal }) => market.list(signal),
    staleTime: PACK_STALE_MS,
  });
  return readOf(query);
}

/** The country a visitor is in, as their device tells it: by its clock, else by its language. */
function marketHere(markets: readonly Market[]): Market | null {
  const here = zoneName();
  const byClock = markets.find(({ timeZone }) => zoneName(timeZone) === here);
  if (byClock !== undefined) return byClock;
  const regions = navigator.languages.map((tag) => new Intl.Locale(tag).region);
  return markets.find(({ marketCode }) => regions.includes(marketCode)) ?? null;
}

/**
 * The countries, and the one the visitor is most likely in: a start for a choice, never the choice
 * itself. `null` when the device does not say, or says one the product is not in yet.
 */
export function useLikelyMarket(): {
  readonly markets: readonly Market[];
  readonly here: Market | null;
} {
  const read = useMarkets();
  const markets = read.kind === 'ready' ? read.value : NO_MARKETS;
  const here = useMemo(() => (markets.length === 0 ? null : marketHere(markets)), [markets]);
  return { markets, here };
}

/** How a country writes and what it calls things, before a company is opened there. */
export function useMarketOf(marketCode: string | null): Read<MarketPack> {
  const { market } = useRepositories();
  const query = useQuery({
    queryKey: queryKeys.marketPack(marketCode ?? ''),
    queryFn: ({ signal }) => market.currentPack(marketCode ?? '', signal),
    enabled: marketCode !== null,
    staleTime: PACK_STALE_MS,
  });
  return readOf(query);
}

const isSystem = (name: string | undefined): name is MeasurementSystem =>
  MEASUREMENT_SYSTEMS.some((system) => system === name);

/**
 * The pack of the company's country, on the company's own clock and in the units that the person, or else
 * the company, chose: how its money, numbers, days and phones are written, its taxes and its address. A
 * newly published one is read as soon as `Me` names it.
 */
export function useCompanyPack(): Read<MarketPack> {
  const { market } = useRepositories();
  const me = useKnownMe();
  const company = me?.company;
  const system = me?.person.measurementSystem ?? company?.measurementSystem;
  const marketCode = company?.marketCode ?? '';
  const query = useQuery({
    queryKey: [...queryKeys.marketPack(marketCode), company?.packRevision],
    queryFn: ({ signal }) => market.currentPack(marketCode, signal),
    enabled: company != null,
    staleTime: PACK_STALE_MS,
  });
  const read = readOf(query);
  const pack = read.kind === 'ready' ? read.value : null;
  const timeZone = company?.timeZone ?? '';
  const own = useMemo(() => {
    if (pack === null) return null;
    const formats = packOnTenantTime(pack.formats, timeZone);
    const measurementSystem = isSystem(system) ? system : formats.measurementSystem;
    return { ...pack, formats: { ...formats, measurementSystem } };
  }, [pack, timeZone, system]);
  return read.kind === 'ready' && own !== null ? { kind: 'ready', value: own } : read;
}
