'use client';
import type { Market } from '@raylinea/contracts';
import {
  companyPack,
  type MarketPack,
  MEASUREMENT_SYSTEMS,
  type MeasurementSystem,
  packOnTenantTime,
  type Read,
  zoneName,
} from '@raylinea/domain';
import { useMemo, useSyncExternalStore } from 'react';
import { marketReads } from '../cache/keys';
import { useRepositories } from './context';
import { useRead } from './first-read';
import { keptUnder, readOf } from './read';
import { useKnownMe } from './seat';

/** A published pack changes a few times a year. */
export const PACK_STALE_MS = 3_600_000;
const NO_MARKETS: readonly Market[] = [];
const never = () => () => {};

/** The countries a company can be opened in. */
export function useMarkets(): Read<readonly Market[]> {
  const { market } = useRepositories();
  const query = useRead({
    ...keptUnder(marketReads.markets(), market.list),
    staleTime: PACK_STALE_MS,
  });
  return readOf(query);
}

/** The countries that the languages of the device name. */
export const regionsSpoken = () => navigator.languages.map((tag) => new Intl.Locale(tag).region);

/** The country a visitor is in, as their device tells it: by its clock, else by its language. */
function marketHere(all: readonly Market[], here: string): Market | null {
  const markets = all.filter(({ isGeneral }) => !isGeneral);
  const byClock = markets.find(({ timeZone }) => zoneName(timeZone) === here);
  if (byClock !== undefined) return byClock;
  const regions = regionsSpoken();
  return markets.find(({ marketCode }) => regions.includes(marketCode)) ?? null;
}

/** The zone of the device; `null` on the server, which stands somewhere else than the visitor. */
export const useZoneHere = () => useSyncExternalStore<string | null>(never, zoneName, () => null);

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
  const zone = useZoneHere();
  const here = useMemo(
    () => (markets.length === 0 || zone === null ? null : marketHere(markets, zone)),
    [markets, zone],
  );
  return { markets, here };
}

/** How a country writes and what it calls things, before a company is opened there. */
export function useMarketOf(marketCode: string | null): Read<MarketPack> {
  const { market } = useRepositories();
  const query = useRead({
    ...keptUnder(marketReads.marketPack(marketCode ?? ''), (signal) =>
      market.currentPack({ marketCode: marketCode ?? '' }, signal),
    ),
    enabled: marketCode !== null,
    staleTime: PACK_STALE_MS,
  });
  return readOf(query);
}

const isSystem = (name: string | undefined): name is MeasurementSystem =>
  MEASUREMENT_SYSTEMS.some((system) => system === name);

/**
 * The pack of the company's country, or the general one with what the company chose itself, on the company's own clock and in the units that the person, or else
 * the company, chose: how its money, numbers, days and phones are written, its taxes and its address. A
 * newly published one is read as soon as `Me` names it.
 */
export function useCompanyPack(): Read<MarketPack> {
  const { market } = useRepositories();
  const me = useKnownMe();
  const company = me?.company;
  const system = me?.person.measurementSystem ?? company?.measurementSystem;
  const marketCode = company?.marketCode ?? '';
  const chosen = company?.own ?? null;
  const country = chosen?.countryCode;
  const query = useRead({
    ...keptUnder(marketReads.marketPack(marketCode, company?.packRevision, country), (signal) =>
      market.currentPack({ marketCode, country }, signal),
    ),
    enabled: company != null,
    staleTime: PACK_STALE_MS,
  });
  const read = readOf(query);
  const pack = read.kind === 'ready' ? read.value : null;
  const timeZone = company?.timeZone ?? '';
  const own = useMemo(() => {
    if (pack === null) return null;
    const ours = companyPack(pack, chosen);
    const formats = packOnTenantTime(ours.formats, timeZone);
    const measurementSystem = isSystem(system) ? system : formats.measurementSystem;
    return { ...ours, formats: { ...formats, measurementSystem } };
  }, [pack, chosen, timeZone, system]);
  return read.kind === 'ready' && own !== null ? { kind: 'ready', value: own } : read;
}
