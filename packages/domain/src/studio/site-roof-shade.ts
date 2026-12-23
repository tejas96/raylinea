import type { Coordinate } from '../format/areas';
import type { GroundPoint } from './ground';
import { pointInside } from './roof-shape';
import { ringBox } from './site-grid';
import { type Eye, type Skyline, shadedAt } from './site-skyline';
import type { CalendarDay, SunPathPoint } from './site-sun';
import { roofEyeAt, type SunBlockers } from './site-sun-blockers';
import { sunDayShadeBy } from './site-sun-chart';
import type { RoofDayShade } from './site-sun-shown';
import { seenFrom } from './site-sunlight';

/**
 * A roof's shade on one day, read over the whole roof (roof step S1): when any part of
 * it is in shade, and when all of it is. The roof's middle alone misses the shade a corner has for
 * hours. Every eye is the shade model's own (`roofEyeAt`) and sees by the chart's own rule
 * (`seenFrom`): the time strip's line and the sun chart's rows read the same times, and Sunlight
 * agrees on every metre. The chart's picture alone is drawn from the roof's middle.
 */

/** A roof's shade is read every metre, as Sunlight is. */
const EYE_STEP_M = 1;
/** A roof is read by this many eyes at the most: a wide one on a wider grid, from edge to edge. */
const EYES_MOST = 64;

/** The eyes over roof `roof` as drawn, spread over the whole of it; none where it has no deck on the map. */
export function roofShadeEyesOf(
  blockers: SunBlockers,
  roof: number,
  corners: readonly GroundPoint[],
): Eye[] {
  const box = ringBox(corners);
  const wide = box.east - box.west;
  const deep = box.north - box.south;
  const step = Math.max(EYE_STEP_M, Math.sqrt((wide * deep) / EYES_MOST));
  // Whole columns and rows, spread evenly from edge to edge of the roof's box.
  const cols = Math.max(1, Math.floor(wide / step));
  const rows = Math.max(1, Math.floor(deep / step));
  const eyes: Eye[] = [];
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      const at = {
        east: box.west + ((c + 0.5) * wide) / cols,
        north: box.south + ((r + 0.5) * deep) / rows,
      };
      if (!pointInside(at, corners)) continue;
      const eye = roofEyeAt(blockers, roof, at);
      if (eye !== null) eyes.push(eye);
    }
  }
  return eyes;
}

/** What each eye sees on the shade model: worked once for the model, read for any day. */
export function roofSkylinesOf(blockers: SunBlockers, eyes: readonly Eye[]): Skyline[] {
  return eyes.map((eye) => seenFrom(blockers, eye));
}

/**
 * The roof's shade on the day `on` of the site's calendar: the stretches some eye is in shade, and
 * those every eye is. No eye: no shade to say.
 */
export function roofDayShadeOf(input: {
  readonly skylines: readonly Skyline[];
  readonly place: Coordinate;
  readonly timeZone: string;
  readonly on: CalendarDay;
}): RoofDayShade {
  const { skylines } = input;
  if (skylines.length === 0) return { part: [], whole: [] };
  // How many eyes the sun is hidden from at a moment, worked once for both reads.
  const hidden = new Map<number, number>();
  const hiddenAt = (point: SunPathPoint): number => {
    let count = hidden.get(point.atMs);
    if (count === undefined) {
      count = 0;
      for (const skyline of skylines) {
        if (shadedAt(skyline, point.elevationDegrees, point.azimuthDegrees)) count += 1;
      }
      hidden.set(point.atMs, count);
    }
    return count;
  };
  return {
    part: sunDayShadeBy({ ...input, shaded: (point) => hiddenAt(point) > 0 }),
    whole: sunDayShadeBy({ ...input, shaded: (point) => hiddenAt(point) === skylines.length }),
  };
}
