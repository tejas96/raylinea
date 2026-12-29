import type { Way } from './panel-rows';

/**
 * What a plane of panels makes against the best one of the place. The energy source
 * answered for a few tilts in eight directions; anything between is read in straight lines. Near the
 * equator a plane may make a little more than the best one, so a share stops at 1.
 */

/** A place's yearly yield by tilt and direction, as `GET /designs/:id/sun-yield` gives it. */
export interface PlaneYields {
  readonly tiltsDeg: readonly number[];
  readonly facingsDeg: readonly number[];
  /** One row for each tilt, one figure for each direction. */
  readonly kwhPerKwp: readonly (readonly number[])[];
}

/** The year of 1 kWp on the best plane of a place, before every loss of the system. */
export interface BareYear {
  readonly kwhPerKwp: number;
  /** `source`: the energy source of record. `built_in`: the market's own table, a guess for the whole district. */
  readonly basis: string;
  /** What the source says of how it came to it; `null` where it gave the year alone. */
  readonly parts: {
    /** The sun on each square metre of the plane, in kWh a year: 1 kWp would give as many with no loss at all. */
    readonly sunKwhM2: number;
    /** Lost where the light comes in at an angle. */
    readonly anglePercent: number;
    /** How far one year stands from the next, in kWh (one standard deviation); `null` where it does not say. */
    readonly spreadKwh: number | null;
    /** The years of weather it read. */
    readonly years: { readonly from: number; readonly to: number } | null;
  } | null;
}

/** What 1 kWp makes in a year at a design's site, as its route gives it. */
export interface SunYield {
  /**
   * After losses, at the best tilt and direction: the proposal's flat ones as the route gives it, the design's
   * own once they are counted (`YearLosses.kwhPerKwp`). `null` where nothing is known.
   */
  readonly kwhPerKwp: number | null;
  /** Before them; `null` where nothing is known, and not there from a server of before it. */
  readonly bare?: BareYear | null;
  readonly best: {
    readonly tiltDeg: number;
    readonly facingDeg: number;
    readonly kwhPerKwp: number;
  } | null;
  readonly planes: PlaneYields | null;
  /** The place's year month by month, January first, read against each other alone; nothing where it is not known. */
  readonly months?: readonly number[] | null;
  readonly asking: boolean;
}

/** The share of the best plane's year a plane makes, 0 to 1, by its tilt and its direction. */
export type PlaneShare = (tiltDeg: number, facingDeg: number) => number;

const DEGREES = 180 / Math.PI;
const FULL_TURN = 360;

/** Where a value stands between two steps of a list that only grows: the lower one, and how far on. */
function betweenSteps(steps: readonly number[], value: number) {
  const last = steps.length - 1;
  const above = steps.findIndex((step) => step > value);
  const low = above < 0 ? last - 1 : Math.max(above - 1, 0);
  const from = steps[low] as number;
  const to = steps[low + 1] ?? from;
  const on = to === from ? 0 : (value - from) / (to - from);
  return { low, high: Math.min(low + 1, last), on: Math.min(1, Math.max(0, on)) };
}

/** The yield of a plane from the place's answers, in straight lines between them. */
function yieldAt(planes: PlaneYields, tiltDeg: number, facingDeg: number): number {
  const tilt = betweenSteps(planes.tiltsDeg, tiltDeg);
  const step = FULL_TURN / planes.facingsDeg.length;
  const turn = (((facingDeg % FULL_TURN) + FULL_TURN) % FULL_TURN) / step;
  const left = Math.floor(turn) % planes.facingsDeg.length;
  const right = (left + 1) % planes.facingsDeg.length;
  const on = turn - Math.floor(turn);
  const line = (row: number) => {
    const at = planes.kwhPerKwp[row] ?? [];
    return (at[left] ?? 0) * (1 - on) + (at[right] ?? 0) * on;
  };
  return line(tilt.low) * (1 - tilt.on) + line(tilt.high) * tilt.on;
}

/** The share of the best plane's year, read from the place's answers; `null` until all are known. */
export function planeShareOf(sun: Pick<SunYield, 'best' | 'planes'>): PlaneShare | null {
  const { best, planes } = sun;
  if (best === null || planes === null || best.kwhPerKwp <= 0) return null;
  return (tiltDeg, facingDeg) => Math.min(1, yieldAt(planes, tiltDeg, facingDeg) / best.kwhPerKwp);
}

/** The tilt from level and the compass direction of a plane, by the way square out of its glass. */
export function planeOfNormal(normal: Way): {
  readonly tiltDeg: number;
  readonly facingDeg: number;
} {
  const flat = Math.hypot(normal.east, normal.north);
  return {
    tiltDeg: Math.atan2(flat, normal.up) * DEGREES,
    facingDeg:
      flat < 1e-9 ? 0 : (Math.atan2(normal.east, normal.north) * DEGREES + FULL_TURN) % FULL_TURN,
  };
}
