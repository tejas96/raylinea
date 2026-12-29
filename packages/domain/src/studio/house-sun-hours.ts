import type { SunHourAt } from './house-sun-read';
import type { OfferWork } from './panel-offers-work';
import { cellPlace, filledCells, type Way } from './panel-rows';
import { type RowStanding, rowsNearOf, towardOf } from './panel-sun';
import {
  GLASS_PLACES,
  glassPlaces,
  type NearSide,
  placesShaded,
  sidesNear,
} from './panel-sun-rows';
import { crownAlong, hitAlong, skylineAtBearing } from './site-skyline';
import type { SunBlockers } from './site-sun-blockers';
import { dotOf } from './view-pin';

/**
 * Where shade lies on the panels at one hour: the sun alone, no light of the sky, over the whole glass of each panel.
 * It reads what the year's share reads, from more places: a shadow on a corner counts.
 */

const RADIANS = Math.PI / 180;
/** A crown that lets less than this through puts the glass in shade. */
const SHADED_UNDER = 0.5;
/** A short shadow of what stands next to a panel is seen too: the read starts one cell of the shade model away from the glass. */
const NEXT_TO_M = 0.25;

/** One hour's sun: its way, and its line over the ground with its rise. */
interface HourSun {
  readonly toward: Way;
  readonly way: { readonly east: number; readonly north: number };
  readonly slope: number;
  /** The far hills hide it from the whole site. */
  readonly behindHills: boolean;
}

function hourSunOf({ azimuthDeg, elevationDeg }: SunHourAt, blockers: SunBlockers | null): HourSun {
  const bearing = azimuthDeg * RADIANS;
  const far = blockers?.far ?? null;
  return {
    toward: towardOf({ azimuthDeg, elevationDeg }),
    way: { east: Math.sin(bearing), north: Math.cos(bearing) },
    slope: Math.tan(elevationDeg * RADIANS),
    behindHills: far !== null && elevationDeg < skylineAtBearing(far, azimuthDeg),
  };
}

/** What stands round the panels keeps this sun from one place of the glass. */
function hidden(blockers: SunBlockers | null, at: Way, { way, slope }: HourSun): boolean {
  if (blockers === null) return false;
  const eye = { east: at.east, north: at.north, height: at.up };
  if (hitAlong(blockers, eye, way, slope, NEXT_TO_M) !== null) return true;
  const crown = blockers.see == null ? null : crownAlong(blockers.see, eye, way, slope, NEXT_TO_M);
  return crown !== null && crown.pass < SHADED_UNDER;
}

/** The share of one panel's glass that the sun of an hour reaches. */
function litShare(
  blockers: SunBlockers | null,
  { places, normal, near }: { places: readonly Way[]; normal: Way; near: readonly NearSide[] },
  sun: HourSun,
): number {
  // Its glass looks away from the sun.
  if (sun.behindHills || dotOf(sun.toward, normal) <= 0) return 0;
  const dark = new Uint8Array(GLASS_PLACES);
  for (const side of near) placesShaded(side, sun.toward, dark);
  const lit = places.filter((at, i) => dark[i] === 0 && !hidden(blockers, at, sun));
  return lit.length / GLASS_PLACES;
}

/** For each hour, each row's panels by their place: the share of the glass in the sun. */
export function hourSharesOf(
  work: OfferWork,
  rows: readonly RowStanding[],
  hours: readonly SunHourAt[],
): readonly (readonly Float32Array[])[] {
  const { blockers } = work.input;
  const suns = hours.map((hour) => hourSunOf(hour, blockers));
  const nearOf = rowsNearOf(rows);
  const shares = suns.map(() =>
    rows.map(({ lay }) => new Float32Array(lay.across * lay.tiers * lay.sides.length)),
  );
  rows.forEach(({ lay, row }, r) => {
    const { middle, near } = nearOf(r);
    for (const cell of filledCells(row)) {
      const normal = lay.sides[cellPlace(lay, cell).side]?.normal;
      if (normal === undefined) continue;
      const places = glassPlaces(middle, lay, cell);
      const glass = { places, normal, near: sidesNear(near, places) };
      suns.forEach((sun, h) => {
        const into = shares[h]?.[r];
        if (into !== undefined) into[cell] = litShare(blockers, glass, sun);
      });
    }
  });
  return shares;
}
