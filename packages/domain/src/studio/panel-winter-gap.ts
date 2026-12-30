import type { Coordinate } from '../format/areas';
import type { PanelMarketFacts } from '../format/panel-facts';
import type { GroundPoint } from './ground';
import { fillFrame, groundAt } from './panel-fill-ground';
import { type SunPosition, sunAt } from './sun';

/**
 * How far one row's shade reaches behind it at its longest: the winter solstice of the
 * site's half of the world, through the hours the market counts, in the sun's own time; and the noon sun of that day.
 */

const RADIANS = Math.PI / 180;
const HOUR_MS = 3_600_000;
const DEGREES_PER_HOUR = 15;
/** The solstices: 21 June, 21 December. */
const JUNE = 5;
const DECEMBER = 11;
const SOLSTICE_DAY = 21;
const HOURS_TO_NOON = 12;
/** The shade is read this often, in hours. */
const STEP_H = 0.5;
/** A sun this low casts no shade worth a gap. */
const LEAST_SUN_DEG = 1;

export type WinterGap = (riseM: number, turnDeg: number) => number;

/** Whether a roof's rows keep out of each other's winter shade: not where a person has them closer. */
export const keepsWinterGap = ({ closer }: { readonly closer?: boolean }): boolean =>
  closer !== true;

/** The sun at one of those hours: how far a metre of height throws its shade, and where it stands. */
interface WinterSun {
  readonly run: number;
  readonly azimuth: number;
}

/** The sun on the winter solstice of a place, at an hour of the sun's own time. */
const winterSunAt = (place: Coordinate, year: number, hour: number): SunPosition =>
  sunAt(
    place,
    Date.UTC(year, place.latitude >= 0 ? DECEMBER : JUNE, SOLSTICE_DAY) +
      (hour - place.longitude / DEGREES_PER_HOUR) * HOUR_MS,
  );

/** The lowest noon sun of the year, and whether it is June's: south of the equator winter is then. */
export const winterNoonOf = (
  place: Coordinate,
  year: number,
): SunPosition & { readonly june: boolean } => ({
  ...winterSunAt(place, year, HOURS_TO_NOON),
  june: place.latitude < 0,
});

function winterSunsOf(
  place: Coordinate,
  facts: PanelMarketFacts,
  year: number,
): readonly WinterSun[] {
  const suns: WinterSun[] = [];
  const { from, to } = facts.winterHours;
  for (let hour = from; hour <= to + 1e-9; hour += STEP_H) {
    const sun = winterSunAt(place, year, hour);
    if (sun.elevationDegrees < LEAST_SUN_DEG) continue;
    suns.push({
      run: 1 / Math.tan(sun.elevationDegrees * RADIANS),
      azimuth: sun.azimuthDegrees * RADIANS,
    });
  }
  return suns;
}

const shadeBy =
  (suns: readonly WinterSun[]): WinterGap =>
  (riseM, turnDeg) => {
    if (riseM <= 0) return 0;
    const turn = turnDeg * RADIANS;
    return suns.reduce(
      (far, sun) => Math.max(far, riseM * sun.run * Math.cos(sun.azimuth - turn)),
      0,
    );
  };

const gapBy =
  (suns: readonly WinterSun[], { winterGapRises }: PanelMarketFacts): WinterGap =>
  (riseM, turnDeg) =>
    Math.max(0, Math.min(shadeBy(suns)(riseM, turnDeg), riseM * winterGapRises));

/**
 * How far the shade reaches behind a row whose high edge stands `riseM` over the next row's low edge,
 * its low edge looking `turnDeg`: the gap that keeps the next row out of it, however long.
 */
export const winterShadeOf = (
  place: Coordinate,
  facts: PanelMarketFacts,
  year: number,
): WinterGap => shadeBy(winterSunsOf(place, facts, year));

/** The gap a layout keeps behind such a row: clear of that shade, and never more than the market's longest. */
export const winterGapOf = (place: Coordinate, facts: PanelMarketFacts, year: number): WinterGap =>
  gapBy(winterSunsOf(place, facts, year), facts);

/**
 * Where a metre of height throws its shade through those hours, for rows that look `turnDeg`: straight
 * back as far as a layout's gap, then sun by sun, none farther than the market's longest gap.
 */
export function winterThrowsOf(
  place: Coordinate,
  facts: PanelMarketFacts,
  year: number,
): (turnDeg: number) => readonly GroundPoint[] {
  const suns = winterSunsOf(place, facts, year);
  const gapOf = gapBy(suns, facts);
  return (turnDeg) => {
    const frame = fillFrame(turnDeg);
    const bySun = suns.map(({ run, azimuth }) => {
      const off = azimuth - turnDeg * RADIANS;
      const [along, back] = [-run * Math.sin(off), run * Math.cos(off)];
      const share = Math.min(1, facts.winterGapRises / Math.max(Math.abs(along), Math.abs(back)));
      return groundAt(frame, along * share, back * share);
    });
    return [groundAt(frame, 0, gapOf(1, turnDeg)), ...bySun];
  };
}
