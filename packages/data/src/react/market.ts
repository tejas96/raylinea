'use client';
import type { Market } from '@raylinea/contracts';
import {
  type MarketPack,
  MEASUREMENT_SYSTEMS,
  type MeasurementSystem,
  packOnTenantTime,
  type Read,
} from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { readOf } from './read';
import { useKnownMe } from './seat';

/** A published pack changes a few times a year. */
const PACK_STALE_MS = 3_600_000;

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
