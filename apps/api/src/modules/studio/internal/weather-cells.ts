import type { CoastLevel, Coordinate } from '@raylinea/domain';

/*
 * The cells the weather tables are read by: the globe cut into squares of a whole
 * fraction of a degree, so "what lies near this pin" is a look-up of a few cells and a little
 * arithmetic, with no map database. One rule for the storm points and both coast levels.
 */

/** The cells a degree is cut into: storms and the coarse coast by whole degrees, the fine by quarters. */
const PER_DEGREE = { storm: 1, coarse: 1, fine: 4 } as const satisfies Record<
  CoastLevel | 'storm',
  number
>;
export type CellGrid = keyof typeof PER_DEGREE;

/**
 * How closely each coast level follows the coast, in metres: the fine one well under the 0.1 km a
 * distance is told to, the coarse one only for the ring search.
 */
const COAST_TOLERANCE_M = { fine: 20, coarse: 500 } as const satisfies Record<CoastLevel, number>;
export const coastToleranceM = (level: CoastLevel): number => COAST_TOLERANCE_M[level];

const QUARTER_TURN = 90;
const HALF_TURN = 180;
const TURN = 360;
const KM_A_DEGREE = 111.32;
const RADIANS = Math.PI / HALF_TURN;
/** Near a pole a degree east is all but nothing: it is never counted as less than this share. */
const LEAST_EAST_SHARE = 0.01;

const wrap = (value: number, turn: number) => ((value % turn) + turn) % turn;

/** The cell at a row and column: rows from the south pole, columns from the date line. */
function cellAt(row: number, column: number, perDegree: number): number {
  const rows = HALF_TURN * perDegree;
  const held = Math.min(rows - 1, Math.max(0, row));
  return held * TURN * perDegree + wrap(column, TURN * perDegree);
}

function rowColumnOf(point: Coordinate, perDegree: number): { row: number; column: number } {
  return {
    row: Math.floor((point.latitude + QUARTER_TURN) * perDegree),
    column: Math.floor((point.longitude + HALF_TURN) * perDegree),
  };
}

/** A longitude brought into −180…180. */
export const longitudeOnEarth = (longitude: number) =>
  wrap(longitude + HALF_TURN, TURN) - HALF_TURN;

/** The cell a point lies in. */
export function cellOf(point: Coordinate, grid: CellGrid): number {
  const { row, column } = rowColumnOf(point, PER_DEGREE[grid]);
  return cellAt(row, column, PER_DEGREE[grid]);
}

/** A segment is looked along this often a cell, so no cell it crosses is missed. */
const LOOKS_A_CELL = 4;

/** The cells a straight segment crosses. */
export function cellsAlong(a: Coordinate, b: Coordinate, grid: CellGrid): Set<number> {
  const reach = Math.max(Math.abs(b.latitude - a.latitude), Math.abs(b.longitude - a.longitude));
  const looks = Math.max(1, Math.ceil(reach * PER_DEGREE[grid] * LOOKS_A_CELL));
  const cells = new Set<number>();
  for (let look = 0; look <= looks; look += 1) {
    const along = look / looks;
    const latitude = a.latitude + (b.latitude - a.latitude) * along;
    const longitude = a.longitude + (b.longitude - a.longitude) * along;
    cells.add(cellOf({ latitude, longitude }, grid));
  }
  return cells;
}

/** A degree east at a latitude, in km, never less than its least share near a pole. */
const kmEastAt = (latitude: number) =>
  KM_A_DEGREE *
  Math.max(LEAST_EAST_SHARE, Math.cos(Math.min(QUARTER_TURN, Math.abs(latitude)) * RADIANS));

/** The box `reachKm` round a point, in degrees, wider east to west toward the poles. */
export function boxRound(point: Coordinate, reachKm: number) {
  const north = reachKm / KM_A_DEGREE;
  const east = Math.min(HALF_TURN, reachKm / kmEastAt(Math.abs(point.latitude) + north));
  return {
    north: Math.min(QUARTER_TURN, point.latitude + north),
    south: Math.max(-QUARTER_TURN, point.latitude - north),
    east: point.longitude + east,
    west: point.longitude - east,
  };
}

/**
 * Every cell a circle of `reachKm` round the pin can touch: the box round it, wider east to west as
 * a degree of longitude shrinks toward the poles.
 */
export function cellsRound(pin: Coordinate, reachKm: number, grid: CellGrid): number[] {
  const perDegree = PER_DEGREE[grid];
  const box = boxRound(pin, reachKm);
  const low = rowColumnOf({ latitude: box.south, longitude: box.west }, perDegree);
  const high = rowColumnOf({ latitude: box.north, longitude: box.east }, perDegree);
  const cells = new Set<number>();
  for (let row = low.row; row <= high.row; row += 1) {
    for (let column = low.column; column <= high.column; column += 1) {
      cells.add(cellAt(row, column, perDegree));
    }
  }
  return [...cells];
}

/** The coarse coast's cells of one ring round the pin's own cell (the pin's own is ring 0). */
export function coarseRing(pin: Coordinate, ring: number): number[] {
  const perDegree = PER_DEGREE.coarse;
  const { row, column } = rowColumnOf(pin, perDegree);
  const cells = new Set<number>();
  for (let step = -ring; step <= ring; step += 1) {
    cells.add(cellAt(row - ring, column + step, perDegree));
    cells.add(cellAt(row + ring, column + step, perDegree));
    cells.add(cellAt(row + step, column - ring, perDegree));
    cells.add(cellAt(row + step, column + ring, perDegree));
  }
  return [...cells];
}

/**
 * How many coarse rings round the pin's own cell hold every cell a circle of `reachKm` round it can
 * touch (`cellsRound`'s box): past them, every line is farther than `reachKm`.
 */
export function ringsCovering(pin: Coordinate, reachKm: number): number {
  const perDegree = PER_DEGREE.coarse;
  const box = boxRound(pin, reachKm);
  const at = rowColumnOf(pin, perDegree);
  const low = rowColumnOf({ latitude: box.south, longitude: box.west }, perDegree);
  const high = rowColumnOf({ latitude: box.north, longitude: box.east }, perDegree);
  return Math.max(
    at.row - low.row,
    high.row - at.row,
    at.column - low.column,
    high.column - at.column,
  );
}

/**
 * How far the pin can be from anything outside the coarse rings read so far: the nearest edge of the
 * block they make, measured where a degree east is shortest, so it never says more than is true.
 */
export function reachPastRings(pin: Coordinate, ring: number): number {
  const { row, column } = rowColumnOf(pin, PER_DEGREE.coarse);
  const south = row - ring - QUARTER_TURN;
  const north = row + ring + 1 - QUARTER_TURN;
  const west = column - ring - HALF_TURN;
  const east = column + ring + 1 - HALF_TURN;
  const eastWest =
    ring >= HALF_TURN
      ? Number.POSITIVE_INFINITY
      : kmEastAt(Math.max(Math.abs(south), Math.abs(north)));
  return Math.min(
    (north - pin.latitude) * KM_A_DEGREE,
    (pin.latitude - south) * KM_A_DEGREE,
    (east - pin.longitude) * eastWest,
    (pin.longitude - west) * eastWest,
  );
}

/*
 * A coast piece is kept as an encoded polyline (Google's algorithm, five decimals, about a metre):
 * three to four times smaller than numbers in `jsonb`, so the fine level stays a few hundred MB.
 */
const PLACES = 100_000;
const CHUNK_BITS = 5;
const CHUNK_MASK = 0x1f;
const MORE = 0x20;
const CHAR_FROM = 63;

function encodeNumber(value: number): string {
  let rest = value < 0 ? ~(value << 1) : value << 1;
  let out = '';
  while (rest >= MORE) {
    out += String.fromCharCode((MORE | (rest & CHUNK_MASK)) + CHAR_FROM);
    rest >>= CHUNK_BITS;
  }
  return out + String.fromCharCode(rest + CHAR_FROM);
}

/** A line of points as one string. */
export function encodeLine(points: readonly Coordinate[]): string {
  let latitude = 0;
  let longitude = 0;
  let out = '';
  for (const point of points) {
    const nextLatitude = Math.round(point.latitude * PLACES);
    const nextLongitude = Math.round(point.longitude * PLACES);
    out += encodeNumber(nextLatitude - latitude) + encodeNumber(nextLongitude - longitude);
    latitude = nextLatitude;
    longitude = nextLongitude;
  }
  return out;
}

/** The points of a line kept by `encodeLine`. */
export function decodeLine(text: string): Coordinate[] {
  const points: Coordinate[] = [];
  let at = 0;
  const next = () => {
    let shift = 0;
    let value = 0;
    let chunk = MORE;
    while (chunk >= MORE && at < text.length) {
      chunk = text.charCodeAt(at) - CHAR_FROM;
      at += 1;
      value |= (chunk & CHUNK_MASK) << shift;
      shift += CHUNK_BITS;
    }
    return value & 1 ? ~(value >> 1) : value >> 1;
  };
  let latitude = 0;
  let longitude = 0;
  while (at < text.length) {
    latitude += next();
    longitude += next();
    points.push({ latitude: latitude / PLACES, longitude: longitude / PLACES });
  }
  return points;
}
