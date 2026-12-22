import type { HeightStep } from '../format/wiring-facts';
import { WIRING_AIR_LEAST_C, WIRING_AIR_MOST_C, type WiringAir } from './wiring';

/**
 * The coldest dawn and the hottest day the strings are cut for (`T-M05-006`), from the weather stations
 * near the site. Air is colder higher up, so a station's record is carried to the site's height, and
 * always to the careful side: a site above its station is colder, one below it is only hotter.
 */

/** The air one station measured, and how high it stands; the height is absent or `null` where not known. */
export interface AirStation {
  readonly station: string;
  readonly km: number;
  readonly lowC: number;
  readonly highC: number;
  readonly heightM?: number | null;
}

/** The site's heat as the weather tells it. */
export interface SiteHeat {
  /** The station near the site; no air in it where none is near, or none is known. */
  readonly value: AirStation | { readonly none: true } | null;
  readonly source: string;
  readonly siteM?: number | null;
  /** The nearest stations farther off, where `value` holds no air; absent while they are not known yet. */
  readonly far?: readonly (AirStation & { readonly source: string })[];
}

const M_A_STEP = 100;
const TENTHS = 10;
/** A tenth of a degree, as a station is read: a site a metre above its station keeps its station's air. */
const toTenth = (celsius: number): number => Math.round(celsius * TENTHS) / TENTHS;

type Carried = Omit<WiringAir, 'from'>;

/** A station's air at the site's height; as measured where one of the two heights is not known. */
function carried(
  { station: name, km, lowC, highC, heightM }: AirStation,
  source: string,
  siteM: number | null | undefined,
  { per100M }: HeightStep,
): Carried {
  const higherM = siteM == null || heightM == null ? null : Math.round(siteM - heightM);
  const step = ((higherM ?? 0) / M_A_STEP) * per100M;
  return {
    // Within what a design may hold: the step of a very high site goes past every record on earth.
    coldC: Math.max(WIRING_AIR_LEAST_C, toTenth(lowC - Math.max(0, step))),
    hotC: Math.min(WIRING_AIR_MOST_C, toTenth(highC - Math.min(0, step))),
    station: { name, km, lowC, highC, higherM, source },
  };
}

/**
 * The air of a site: the near station's, else the coldest and the hottest of the far ones, and then
 * never warmer at dawn than `farWarmestC`. `null` where no station is in reach, or none is known yet: a
 * person may type it.
 */
export function wiringAirOf(heat: SiteHeat, step: HeightStep): WiringAir | null {
  const { value, source, siteM, far = [] } = heat;
  if (value !== null && 'lowC' in value) {
    return { ...carried(value, source, siteM, step), from: 'station' };
  }
  const all = far.map((station) => carried(station, station.source, siteM, step));
  const [coldest] = [...all].sort((a, b) => a.coldC - b.coldC);
  if (coldest === undefined) return null;
  return {
    coldC: Math.min(coldest.coldC, step.farWarmestC),
    hotC: Math.max(...all.map(({ hotC }) => hotC)),
    from: 'far_station',
    station: coldest.station,
  };
}
