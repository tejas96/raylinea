import type { SiteWeatherWire, WeatherFact } from '@raylinea/contracts';
import { type HeightStep, type WiringAir, wiringAirOf } from '@raylinea/domain';

/** The coldest dawn and the hottest day of the site, as far as they are known (`T-M05-006`). */
export type WiringAirRead =
  | { readonly kind: 'known'; readonly air: WiringAir }
  | { readonly kind: 'coming' }
  /** No station is in reach, or it could not be read: a person may type it. */
  | { readonly kind: 'unknown' };

type HeatFact = Extract<WeatherFact, { readonly key: 'heat' }>;

/** The air from the site's weather. The far stations come after the near one's answer: they are waited for. */
export function wiringAirRead(
  wire: SiteWeatherWire | null,
  failed: boolean,
  step: HeightStep,
): WiringAirRead {
  const heat = wire?.facts.find((fact): fact is HeatFact => fact.key === 'heat');
  const air = heat === undefined ? null : wiringAirOf(heat, step);
  if (air !== null) return { kind: 'known', air };
  const waits = wire === null || (wire.asking && heat?.far === undefined);
  return waits && !failed ? { kind: 'coming' } : { kind: 'unknown' };
}

/** The air a person typed, as the design keeps it. */
export const airTyped = ({ coldC, hotC }: Pick<WiringAir, 'coldC' | 'hotC'>): WiringAir => ({
  ...{ coldC, hotC, from: 'typed', station: null },
});
