import type { Coordinate } from '@raylinea/domain';
import { z } from 'zod';

/*
 * The heights kept for a place (`T-M05-006`): a grid over its tenth of a degree, a point each 100 m, so
 * the exact pin's height is read here at each view and the pin itself never leaves us; and the height of
 * each weather station whose air is carried to the place.
 */

/**
 * The grid of heights over a place. Its step is a thousandth of a degree, about 110 m: a hill town climbs a
 * kilometre inside one place. Its points a side: a place is a tenth of a degree, both its edges in.
 */
export const siteGrid = { stepDeg: 0.001, side: 101 } as const;
const HALF_PLACE_DEG = 0.05;

const metres = z.number().nullable();
const heightAtSchema = z.object({ latitude: z.number(), longitude: z.number(), m: metres });
export type HeightAt = z.infer<typeof heightAtSchema>;

/** Metres above the sea: the grid's rows from the north, each from the west. */
export const heightsSchema = z.object({
  grid: z.array(metres).length(siteGrid.side * siteGrid.side),
  stations: z.array(heightAtSchema),
});
export type KeptHeights = z.infer<typeof heightsSchema>;

/** The north-west corner of a place's grid. */
export const siteGridCorner = (place: Coordinate): Coordinate => ({
  latitude: place.latitude + HALF_PLACE_DEG,
  longitude: place.longitude - HALF_PLACE_DEG,
});

/** How high the exact pin stands, from its place's grid. */
export function siteHeightOf(
  { grid }: KeptHeights,
  place: Coordinate,
  pin: Coordinate,
): number | null {
  const corner = siteGridCorner(place);
  const step = (degrees: number) =>
    Math.min(siteGrid.side - 1, Math.max(0, Math.round(degrees / siteGrid.stepDeg)));
  const row = step(corner.latitude - pin.latitude);
  return grid[row * siteGrid.side + step(pin.longitude - corner.longitude)] ?? null;
}

const sameAt = (a: Coordinate, b: Coordinate): boolean =>
  a.latitude === b.latitude && a.longitude === b.longitude;

/** A station's kept height: `undefined` where it was not asked, `null` where the map holds none. */
export const stationHeightOf = (
  { stations }: KeptHeights,
  station: Coordinate,
): number | null | undefined => stations.find((each) => sameAt(each, station))?.m;
