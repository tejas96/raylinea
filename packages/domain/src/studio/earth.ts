/** The Earth's shape as every place of the studio is measured on it: WGS 84's ellipsoid, one copy. */

/** Its radius at the equator, m: the one Web Mercator's tiles are cut by too. */
export const EARTH_RADIUS_M = 6_378_137;
export const EARTH_FLATTENING = 1 / 298.257_223_563;
const E2 = EARTH_FLATTENING * (2 - EARTH_FLATTENING);

export const RADIANS = Math.PI / 180;

/**
 * A metre north and a metre east on the ellipsoid at a latitude, in degrees: by its two radii of
 * curvature, so a metre is a metre at every latitude. On a round Earth a length north reads 0.7 % too
 * long at the equator.
 */
export function degreesPerMetre(latitude: number): {
  readonly north: number;
  readonly east: number;
} {
  const sin = Math.sin(latitude * RADIANS);
  const w = Math.sqrt(1 - E2 * sin * sin);
  const meridian = (EARTH_RADIUS_M * (1 - E2)) / (w * w * w);
  const primeVertical = EARTH_RADIUS_M / w;
  return {
    north: 1 / (meridian * RADIANS),
    east: 1 / (primeVertical * Math.cos(latitude * RADIANS) * RADIANS),
  };
}
