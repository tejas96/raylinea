import { degreesPerMetre, EARTH_RADIUS_M, RADIANS } from './earth';
import { utmOf, utmZoneOfEpsg } from './site-utm';

/**
 * The place systems a drone map is drawn in, as far as the studio reads them: UTM
 * zones on WGS 84, WGS 84 itself in degrees, and Web Mercator — what drone tools write. A map in
 * another system has its scale read when its unit is the metre, and its place is not.
 */

export interface LatLon {
  readonly latitude: number;
  readonly longitude: number;
}

/** A point in a map system's own units: metres east and north for a grid, degrees for WGS 84. */
export interface MapPoint {
  readonly x: number;
  readonly y: number;
}

export type MapSystem =
  | { readonly kind: 'utm'; readonly zone: number; readonly south: boolean }
  | { readonly kind: 'geographic' }
  | { readonly kind: 'mercator' };

/** The EPSG codes read: WGS 84; Web Mercator under its three names; UTM north 32601–60, south 32701–60. */
const WGS84 = 4326;
const MERCATOR_CODES: readonly number[] = [3857, 3785, 900913];

/** The system an EPSG code names; `null` for one the studio does not read. */
export function mapSystemOf(epsg: number | null | undefined): MapSystem | null {
  if (epsg === null || epsg === undefined) return null;
  if (epsg === WGS84) return { kind: 'geographic' };
  if (MERCATOR_CODES.includes(epsg)) return { kind: 'mercator' };
  const utm = utmZoneOfEpsg(epsg);
  return utm === null ? null : { kind: 'utm', zone: utm.zone, south: !utm.north };
}

/** Where a point on the globe lies in a map system. */
export function projected(system: MapSystem, at: LatLon): MapPoint {
  switch (system.kind) {
    case 'geographic':
      return { x: at.longitude, y: at.latitude };
    case 'mercator':
      return {
        x: EARTH_RADIUS_M * at.longitude * RADIANS,
        y: EARTH_RADIUS_M * Math.log(Math.tan(Math.PI / 4 + (at.latitude * RADIANS) / 2)),
      };
    case 'utm': {
      const { easting, northing } = utmOf(at, { zone: system.zone, north: !system.south });
      return { x: easting, y: northing };
    }
  }
}

/**
 * How the map system lies at a point: how many of its units a true metre east and a true metre
 * north are (they differ in WGS 84's degrees), and how far its north turns from true north,
 * clockwise — a UTM grid's convergence. Read from two steps of a metre on the globe, so it holds
 * for every system the same way.
 */
export function gridAt(
  system: MapSystem,
  at: LatLon,
): {
  readonly unitsPerMetreX: number;
  readonly unitsPerMetreY: number;
  readonly northTurnDeg: number;
} {
  const here = projected(system, at);
  const step = degreesPerMetre(at.latitude);
  const north = projected(system, { ...at, latitude: at.latitude + step.north });
  const east = projected(system, { ...at, longitude: at.longitude + step.east });
  const dNorth = { x: north.x - here.x, y: north.y - here.y };
  const dEast = { x: east.x - here.x, y: east.y - here.y };
  return {
    unitsPerMetreX: Math.hypot(dEast.x, dEast.y),
    unitsPerMetreY: Math.hypot(dNorth.x, dNorth.y),
    // True north drawn on the grid leans this far from grid north; the map turns back by it.
    northTurnDeg: Math.atan2(dNorth.x, dNorth.y) / RADIANS,
  };
}
