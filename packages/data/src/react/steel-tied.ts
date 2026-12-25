import type { SiteWeatherWire } from '@raylinea/contracts';
import { codeWindOf, type SteelTiedWhy } from '@raylinea/domain';
import type { SteelStorm, SteelStormMissing, SteelStormSaid } from './steel-roofs-view';

/**
 * Whether block feet start tied into the slab: a cyclone passed within the
 * weather's reach of the site (100 km since 1980), or the code's wind of its district is this high. A
 * start from the facts, never a verdict: plain blocks stay one tap away. `null` where neither
 * is so, or neither is known.
 */
export function steelTiedOf(
  weather: SiteWeatherWire | null,
  tieFromWindMs: number,
): SteelTiedWhy | null {
  const facts = weather?.facts ?? [];
  const storms = facts.find((fact) => fact.key === 'cyclones');
  if (storms?.key === 'cyclones' && (storms.value?.length ?? 0) > 0) return { kind: 'storms' };
  const wind = facts.find((fact) => fact.key === 'code_wind');
  if (wind?.key !== 'code_wind' || wind.value === null || !('bands' in wind.value)) return null;
  const { bands } = wind.value;
  const code = codeWindOf(bands);
  if (code === null || Math.max(...bands.flatMap((band) => band.ms)) < tieFromWindMs) return null;
  return { kind: 'wind', lowKmh: code.lowKmh, highKmh: code.highKmh };
}

/**
 * The storm fact a plain start lacks, so the step says it rather than start plain with no word — still
 * asked while the weather is, not known once its asking is done: the code's wind first (the site's
 * district, then the code's own table), then the cyclones near. `null` where feet start tied, or both
 * facts are known.
 */
export function steelStormMissingOf(
  weather: SiteWeatherWire,
  tied: SteelTiedWhy | null,
): SteelStormMissing | null {
  if (tied !== null) return null;
  const wind = weather.facts.find((fact) => fact.key === 'code_wind');
  if (wind?.key === 'code_wind' && wind.value !== null && 'needsDistrict' in wind.value)
    return { kind: 'unknown', fact: 'district', source: null };
  if (wind?.key !== 'code_wind' || wind.value === null)
    return { kind: 'unknown', fact: 'wind', source: wind?.source ?? null };
  const storms = weather.facts.find((fact) => fact.key === 'cyclones');
  return storms?.key === 'cyclones' && storms.value !== null
    ? null
    : { kind: 'unknown', fact: 'cyclones', source: storms?.source ?? null };
}

/** The storm facts as the card and the feet's sheet say them: *Try again* stays the step's own act. */
export const stormSaidOf = (storm: SteelStorm | null): SteelStormSaid | null =>
  storm === null || storm.kind !== 'failed' ? storm : { kind: 'failed' };
