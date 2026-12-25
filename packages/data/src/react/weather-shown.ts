import type { SiteWeatherWire, WeatherFact, WeatherFactKey } from '@raylinea/contracts';
import {
  barGrowthMm,
  codeWindOf,
  kmhOf,
  rainLitresOf,
  steelInSunC,
  WIND_AGREE_LEAST,
  windNearOf,
  windSecondOf,
  windTopOf,
  windWayOf,
} from '@raylinea/domain';
import type {
  CodeWindShown,
  HeatShown,
  StormsShown,
  WeatherChip,
  WeatherFacts,
  WeatherRead,
  WeatherValue,
  WindShown,
} from './weather-view';

/**
 * What each chip of the weather view shows, read from the server's answer.
 * A fact still being asked stands as coming, so its place waits in grey and fills as it arrives.
 */

/** The code's facts come from the market's pack at once: their `null` is never one still coming. */
const FROM_THE_PACK: ReadonlySet<WeatherFactKey> = new Set([
  'code_wind',
  'quake_zone',
  'rain_hour',
]);

const COMING = { kind: 'coming', value: null, said: null } as const;

function readOf<K extends WeatherFactKey>(wire: SiteWeatherWire | null, key: K): WeatherRead<K> {
  if (wire === null) return COMING;
  // A key this release does not know is never looked for: it is passed over.
  const fact = wire.facts.find(
    (each): each is Extract<WeatherFact, { readonly key: K }> => each.key === key,
  );
  if (fact === undefined)
    return wire.asking ? COMING : { kind: 'unknown', value: null, said: null };
  const said = { source: fact.source, at: fact.at, oneSource: fact.oneSource };
  if (fact.value === null) {
    return wire.asking && !FROM_THE_PACK.has(key) ? COMING : { kind: 'unknown', value: null, said };
  }
  return { kind: 'known', value: fact.value as WeatherValue<K>, said };
}

/** Every fact of the answer by its key; each coming while the answer is not in. */
export function weatherFactsOf(wire: SiteWeatherWire | null): WeatherFacts {
  return {
    wind_rose: readOf(wire, 'wind_rose'),
    code_wind: readOf(wire, 'code_wind'),
    gust: readOf(wire, 'gust'),
    cyclones: readOf(wire, 'cyclones'),
    rain_day: readOf(wire, 'rain_day'),
    rain_hour: readOf(wire, 'rain_hour'),
    heat: readOf(wire, 'heat'),
    snow: readOf(wire, 'snow'),
    sea_km: readOf(wire, 'sea_km'),
    quake_zone: readOf(wire, 'quake_zone'),
    quakes: readOf(wire, 'quakes'),
  };
}

/** The wind at the side looked at; `null` until the rose is known. */
export function windShownOf(
  read: WeatherRead<'wind_rose'>,
  picked: number | null,
): WindShown | null {
  if (read.kind !== 'known') return null;
  const { sides, agree } = read.value;
  const top = windTopOf(sides);
  if (top === -1) return null;
  const side = picked !== null && picked >= 0 && picked < sides.length ? picked : top;
  const at = sides[side] as (typeof sides)[number];
  const second = side === top ? windSecondOf(sides, top) : null;
  return {
    side,
    top: side === top,
    sides: sides.map(({ deg, share }) => ({ deg, share })),
    way: windWayOf(at.deg),
    near: windNearOf(sides, side),
    lowKmh: kmhOf(at.lowMs),
    highKmh: kmhOf(at.highMs),
    second: second === null ? null : windWayOf((sides[second] as (typeof sides)[number]).deg),
    agree,
    loose: agree !== null && agree < WIND_AGREE_LEAST,
    said: read.said,
  };
}

/**
 * The edition of the market's code table a code fact was read from; `null` where the market holds no
 * code facts yet, or the fact is not in the answer.
 */
export function codeVersionOf(
  wire: SiteWeatherWire | null,
  key: 'code_wind' | 'quake_zone',
): string | null {
  const fact = wire?.facts.find((each) => each.key === key);
  return fact !== undefined && 'version' in fact ? fact.version : null;
}

/**
 * The code's wind: every band of the district, or why there is none. One not known that names no
 * table's edition is one the market holds no code facts for: not known for the country yet.
 */
export function codeWindShownOf(
  read: WeatherRead<'code_wind'>,
  version: string | null,
): CodeWindShown {
  if (read.kind === 'coming') return { kind: 'coming' };
  if (read.kind === 'unknown') {
    return version === null ? { kind: 'country_unknown' } : { kind: 'district_unknown' };
  }
  const { value, said } = read;
  if (!('bands' in value)) return { kind: 'district' };
  const code = codeWindOf(value.bands);
  if (code === null) return { kind: 'district_unknown' };
  return {
    kind: 'bands',
    ...code,
    code: value.code,
    years: value.years,
    said,
  };
}

/** The nearest cyclone and the strongest gust measured, each wind in km/h. */
export function stormsShownOf(facts: WeatherFacts): StormsShown {
  const { cyclones, gust } = facts;
  const first = cyclones.kind === 'known' ? cyclones.value[0] : undefined;
  return {
    nearest:
      first === undefined
        ? null
        : {
            name: first.name,
            day: first.day,
            km: first.km,
            kmh: first.ms === null ? null : kmhOf(first.ms),
            agency: first.agency,
          },
    gustKmh: gust.kind === 'known' && 'ms' in gust.value ? kmhOf(gust.value.ms) : null,
  };
}

/** How much the longest bar grows from the coldest night to steel in the summer sun. */
export function heatShownOf(read: WeatherRead<'heat'>, longestM: number | null): HeatShown {
  if (read.kind !== 'known' || !('highC' in read.value)) {
    return { longestM, growthMm: null, sunC: null };
  }
  const { lowC, highC } = read.value;
  return {
    longestM,
    growthMm: longestM === null ? null : barGrowthMm(longestM, lowC, highC),
    sunC: steelInSunC(highC),
  };
}

/** The litres the wettest day brings to the roofs with panels; `null` while that day is not known. */
export function rainLitresShownOf(read: WeatherRead<'rain_day'>, areaM2: number): number | null {
  if (read.kind !== 'known' || !('mm' in read.value)) return null;
  return rainLitresOf(areaM2, read.value.mm);
}

/** The deepest snow, cm; `null` where none fell or it is not known. */
export function snowCmOf(read: WeatherRead<'snow'>): number | null {
  return read.kind === 'known' && 'cm' in read.value ? read.value.cm : null;
}

/**
 * The chips with nothing to show at this place, drawn faint (Snow rests at Sangli): snow where
 * none falls, edges where the market's code names no strip.
 */
export function restingChipsOf(facts: WeatherFacts, edges: boolean): WeatherChip[] {
  const snow = facts.snow;
  const none = snow.kind === 'known' && 'none' in snow.value;
  return [...(none ? (['snow'] as const) : []), ...(edges ? [] : (['edges'] as const))];
}
