import type { SiteWeatherWire, WeatherFactKey } from '@raylinea/contracts';
import type { SteelLand } from '@raylinea/domain';
import type { DrawingAsk } from '@raylinea/domain/studio-kernel';
import { heatCOf, seaKmOf } from './use-steel-rows';
import { weatherFactsOf } from './weather-shown';
import type { WeatherRead, WeatherValue } from './weather-view';

/** A fact of the weather as a cover is told it: a fact still asked, or one that could not be, is not read. */
const toldOf = <Key extends WeatherFactKey, Told>(
  fact: WeatherRead<Key>,
  say: (value: WeatherValue<Key>) => Told | null,
): Told | null | 'unread' => {
  if (fact.kind === 'known') return say(fact.value);
  return fact.kind === 'coming' ? 'unread' : null;
};

/** The place as the cover of the drawings names it, by the market's codes. */
export function drawingPlaceOf(
  weather: SiteWeatherWire | null,
  land: SteelLand | undefined,
  /** Within so many kilometres of the sea the panels and the bolts need more. */
  seaWithinKm: number,
): DrawingAsk['place'] {
  const { code_wind, quake_zone, heat, sea_km } = weatherFactsOf(weather);
  return {
    wind: toldOf(code_wind, (value) => {
      const speeds = 'bands' in value ? value.bands.flatMap((band) => band.ms) : [];
      return speeds.length === 0 ? null : { low: Math.min(...speeds), high: Math.max(...speeds) };
    }),
    quake: toldOf(quake_zone, (value) => {
      const zones = 'zones' in value ? value.zones.map(({ zone }) => zone) : [];
      return zones.length === 0 ? null : zones;
    }),
    land: land?.terrain ?? null,
    air: toldOf(heat, () => heatCOf(weather)),
    bySea: toldOf(sea_km, () => {
      const seaKm = seaKmOf(weather);
      return seaKm === null ? null : seaKm <= seaWithinKm;
    }),
  };
}
