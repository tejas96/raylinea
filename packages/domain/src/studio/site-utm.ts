import type { Coordinate } from '../format/areas';
import { degreesPerMetre, EARTH_FLATTENING, EARTH_RADIUS_M, RADIANS } from './earth';

/**
 * UTM, the grid Google's height maps are laid on, most drone maps are drawn in and a surveyor sets out
 * by: a place on the globe to metres east and north in its zone. The height map is read onto the site's
 * own ground through it, so the zone's turn off true north — up to 3° at a zone's edge — never moves a
 * roof.
 */

export interface UtmZone {
  readonly zone: number;
  readonly north: boolean;
}

export interface UtmPoint {
  readonly easting: number;
  readonly northing: number;
}

const K0 = 0.9996;
const FALSE_EASTING = 500_000;
const FALSE_NORTHING_SOUTH = 10_000_000;
const EPSG_NORTH = 32_600;
const EPSG_SOUTH = 32_700;
const ZONES = 60;
const ZONE_DEGREES = 6;
const HALF_TURN = 180;
/** Half the length that a zone's scale is measured on. */
const HALF_LENGTH_M = 50;

/** The zone an EPSG code names (326xx north, 327xx south); `null` for any other grid. */
export function utmZoneOfEpsg(epsg: number): UtmZone | null {
  if (epsg > EPSG_NORTH && epsg <= EPSG_NORTH + ZONES)
    return { zone: epsg - EPSG_NORTH, north: true };
  if (epsg > EPSG_SOUTH && epsg <= EPSG_SOUTH + ZONES)
    return { zone: epsg - EPSG_SOUTH, north: false };
  return null;
}

/** The zone a place lies in, by its longitude: zone 1 begins at the 180° line, and it lies in zone 1. */
export const utmZoneAt = ({ latitude, longitude }: Coordinate): UtmZone => ({
  zone: (Math.floor((longitude + HALF_TURN) / ZONE_DEGREES) % ZONES) + 1,
  north: latitude >= 0,
});

/** Krüger's series to n⁴: millimetre-true across a zone (Karney, "Transverse Mercator with an accuracy of a few nanometres"). */
const N = EARTH_FLATTENING / (2 - EARTH_FLATTENING);
const RECTIFYING_M = (EARTH_RADIUS_M / (1 + N)) * (1 + N ** 2 / 4 + N ** 4 / 64);
const ALPHA = [
  N / 2 - (2 / 3) * N ** 2 + (5 / 16) * N ** 3 + (41 / 180) * N ** 4,
  (13 / 48) * N ** 2 - (3 / 5) * N ** 3 + (557 / 1440) * N ** 4,
  (61 / 240) * N ** 3 - (103 / 140) * N ** 4,
  (49561 / 161280) * N ** 4,
];
const TWO_SQRT_N = (2 * Math.sqrt(N)) / (1 + N);

/**
 * How long a true metre is in its zone at a place: 0.9996 in the middle of the zone, over 1 towards its
 * edges, the same in every direction.
 */
export function utmScaleAt(place: Coordinate): number {
  const zone = utmZoneAt(place);
  const { north } = degreesPerMetre(place.latitude);
  const [from, to] = [-HALF_LENGTH_M, HALF_LENGTH_M].map((metres) =>
    utmOf({ ...place, latitude: place.latitude + metres * north }, zone),
  ) as [UtmPoint, UtmPoint];
  const long = Math.hypot(to.easting - from.easting, to.northing - from.northing);
  return long / (2 * HALF_LENGTH_M);
}

/** A place on the globe in a UTM zone's metres. */
export function utmOf({ latitude, longitude }: Coordinate, zone: UtmZone): UtmPoint {
  const middleDeg = (zone.zone - 1) * ZONE_DEGREES - HALF_TURN + ZONE_DEGREES / 2;
  const phi = latitude * RADIANS;
  const lambda = (longitude - middleDeg) * RADIANS;
  const t = Math.sinh(
    Math.atanh(Math.sin(phi)) - TWO_SQRT_N * Math.atanh(TWO_SQRT_N * Math.sin(phi)),
  );
  const xi = Math.atan2(t, Math.cos(lambda));
  const eta = Math.atanh(Math.sin(lambda) / Math.sqrt(1 + t * t));
  let x = eta;
  let y = xi;
  ALPHA.forEach((alpha, i) => {
    const j = 2 * (i + 1);
    x += alpha * Math.cos(j * xi) * Math.sinh(j * eta);
    y += alpha * Math.sin(j * xi) * Math.cosh(j * eta);
  });
  return {
    easting: FALSE_EASTING + K0 * RECTIFYING_M * x,
    northing: (zone.north ? 0 : FALSE_NORTHING_SOUTH) + K0 * RECTIFYING_M * y,
  };
}
