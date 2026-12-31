import { MM_PER_M } from '../format/measurement';
import { ridgeGapOf } from './frame-ends';
import type { GroundPoint } from './ground';
import type { PanelFacts, PanelRow } from './panels';

/**
 * Where a row's panels stand: the one reading of a saved row, which the top view, the
 * 3D model, the shade, the fill and the checker all draw from. A row stands on a surface — a flat
 * roof, or one side of a sloped one — and everything here is counted from that surface.
 */

/** The surface a row stands on: its slope from level, and the compass way it falls. */
export interface RowGround {
  readonly slopeDeg: number;
  readonly downDeg: number;
}

/** A flat roof. */
export const LEVEL_GROUND: RowGround = { slopeDeg: 0, downDeg: 0 };

/** A way in space: east, north and up. */
export interface Way {
  readonly east: number;
  readonly north: number;
  readonly up: number;
}

const RADIANS = Math.PI / 180;

const times = (way: Way, by: number): Way => ({
  east: way.east * by,
  north: way.north * by,
  up: way.up * by,
});
const plus = (a: Way, b: Way): Way => ({
  east: a.east + b.east,
  north: a.north + b.north,
  up: a.up + b.up,
});
const crossOf = (a: Way, b: Way): Way => ({
  east: a.north * b.up - a.up * b.north,
  north: a.up * b.east - a.east * b.up,
  up: a.east * b.north - a.north * b.east,
});

/** The way square out of a surface. */
export function normalOf({ slopeDeg, downDeg }: RowGround): Way {
  const slope = slopeDeg * RADIANS;
  const down = downDeg * RADIANS;
  return {
    east: Math.sin(slope) * Math.sin(down),
    north: Math.sin(slope) * Math.cos(down),
    up: Math.cos(slope),
  };
}

/** A ring seen from above as it lies on a surface: longer down its slope. */
export function onSurface(
  { slopeDeg, downDeg }: RowGround,
  ring: readonly GroundPoint[],
): readonly GroundPoint[] {
  if (slopeDeg === 0) return ring;
  const more = 1 / Math.cos(slopeDeg * RADIANS) - 1;
  const [east, north] = [Math.sin(downDeg * RADIANS), Math.cos(downDeg * RADIANS)];
  return ring.map((at) => {
    const by = (at.east * east + at.north * north) * more;
    return { east: at.east + east * by, north: at.north + north * by };
  });
}

/** One panel's size as a row lays it: along the row, and up its tilt. */
export interface PanelSize {
  readonly alongM: number;
  readonly upM: number;
}

/** A panel's size in a row laid `way`; `null` while its datasheet gives no length or width. */
export function panelSizeOf(
  spec: Pick<PanelFacts, 'lengthMm' | 'widthMm'>,
  way: PanelRow['way'],
): PanelSize | null {
  if (spec.lengthMm === null || spec.widthMm === null) return null;
  const long = spec.lengthMm / MM_PER_M;
  const short = spec.widthMm / MM_PER_M;
  // A way a later build wrote is drawn as the first one.
  return way === 'sideways' ? { alongM: long, upM: short } : { alongM: short, upM: long };
}

/** One side of a row: the ways its panels run, and where the middle of its lowest tier stands. */
export interface RowSide {
  /** Along the row, from the place counted first to the last. */
  readonly along: Way;
  /** Up the tilt, from the low edge to the high one. */
  readonly up: Way;
  /** Square out of the panels' glass. */
  readonly normal: Way;
  /** From the row's middle to the middle of this side's panels. */
  readonly off: Way;
}

/** A row laid out: its panels' size and gap, its one or two sides, and what it measures from above. */
export interface RowLay {
  readonly size: PanelSize;
  readonly gapM: number;
  readonly across: number;
  readonly tiers: number;
  readonly sides: readonly RowSide[];
  /** How far apart a tent's two sides stand at its top, level (`ridgeGapOf`); `null` for a plain row. */
  readonly ridgeGapM: number | null;
  /** The whole table seen from above: along the row, and across it. */
  readonly wideM: number;
  readonly deepM: number;
  /** How far the high edge stands over the low one, square to the surface. */
  readonly riseM: number;
}

type Laid = Pick<PanelRow, 'form' | 'turnDeg' | 'way' | 'across' | 'up' | 'tilt' | 'gap' | 'hold'>;

/** The ways of a row's one side: low edge looking `turnDeg`, tilted from its surface. */
function waysOf(ground: RowGround, turnDeg: number, tiltDeg: number) {
  const out = normalOf(ground);
  const turn = turnDeg * RADIANS;
  // Along the row, square to the way it looks, in the surface: its first place is at the left of a
  // person who looks the way the low edge looks.
  const front: Way = { east: Math.sin(turn), north: Math.cos(turn), up: 0 };
  const flat = crossOf(out, front);
  const length = Math.hypot(flat.east, flat.north, flat.up);
  const along = times(flat, -1 / length);
  // Up the surface, away from the way it looks.
  const back = crossOf(along, out);
  const tilt = tiltDeg * RADIANS;
  return {
    along,
    up: plus(times(back, Math.cos(tilt)), times(out, Math.sin(tilt))),
    normal: plus(times(out, Math.cos(tilt)), times(back, -Math.sin(tilt))),
    back,
  };
}

/** How far `count` panels in a line reach, the gaps between them with them. */
export const panelsLongOf = (count: number, sideM: number, gapM: number): number =>
  count * sideM + (count - 1) * gapM;

/** A row laid out on its surface. */
export function rowLayOf(row: Laid, size: PanelSize, ground: RowGround = LEVEL_GROUND): RowLay {
  const gapM = row.gap.metres;
  const deep = panelsLongOf(row.up, size.upM, gapM);
  const tiltDeg = row.tilt.degrees;
  const first = waysOf(ground, row.turnDeg, tiltDeg);
  const flat = deep * Math.cos(tiltDeg * RADIANS);
  const ridgeGapM = row.form === 'tent' ? ridgeGapOf(row, gapM) : null;
  const bothM = ridgeGapM === null ? null : 2 * flat + ridgeGapM;
  const one = (ways: ReturnType<typeof waysOf>): RowSide => ({
    along: ways.along,
    up: ways.up,
    normal: ways.normal,
    // The two sides of a tent stand back to back, their gap between them at the top.
    off: times(ways.back, ridgeGapM === null ? 0 : -(flat + ridgeGapM) / 2),
  });
  const sides =
    bothM !== null ? [one(first), one(waysOf(ground, row.turnDeg + 180, tiltDeg))] : [one(first)];
  const seen =
    bothM === null
      ? deep * Math.hypot(first.up.east, first.up.north)
      : bothM * Math.hypot(first.back.east, first.back.north);
  return {
    size,
    gapM,
    across: row.across,
    tiers: row.up,
    sides,
    ridgeGapM,
    wideM: panelsLongOf(row.across, size.alongM, gapM),
    deepM: seen,
    riseM: deep * Math.sin(tiltDeg * RADIANS),
  };
}

/** How many places a row has, taken out or not. */
export const cellsOf = (row: Pick<PanelRow, 'form' | 'across' | 'up'>): number =>
  row.across * row.up * (row.form === 'tent' ? 2 : 1);

/** How many panels a row holds. */
export const panelsIn = (row: Pick<PanelRow, 'form' | 'across' | 'up' | 'out'>): number =>
  cellsOf(row) - row.out.length;

/** How many panels the rows hold. */
export const panelsInRows = (rows: readonly Omit<PanelRow, 'id'>[]): number =>
  rows.reduce((sum, row) => sum + panelsIn(row), 0);

/** The place `cell` names in a row, from its middle: how far along, up the tilt, and on which side. */
export function cellPlace(lay: RowLay, cell: number) {
  const perSide = lay.across * lay.tiers;
  const side = Math.floor(cell / perSide);
  const inSide = cell - side * perSide;
  const tier = Math.floor(inSide / lay.across);
  const place = inSide - tier * lay.across;
  const { alongM, upM } = lay.size;
  return {
    side,
    tier,
    place,
    alongM: (place - (lay.across - 1) / 2) * (alongM + lay.gapM),
    upM: (tier - (lay.tiers - 1) / 2) * (upM + lay.gapM),
  };
}

/** A place of a row in space, from its middle: `along` and `up` metres off the cell's own middle. */
export function cellPoint(lay: RowLay, cell: number, along = 0, up = 0): Way {
  const at = cellPlace(lay, cell);
  const side = lay.sides[at.side] as RowSide;
  const on = plus(times(side.along, at.alongM + along), times(side.up, at.upM + up));
  return plus(side.off, on);
}

const onGround = (at: GroundPoint, way: Way): GroundPoint => ({
  east: at.east + way.east,
  north: at.north + way.north,
});

/** A place's column along the row, the second side of a tent read the first side's way. */
export const columnOf = (row: Pick<PanelRow, 'across'>, lay: RowLay, cell: number): number => {
  const { side, place } = cellPlace(lay, cell);
  return side === 0 ? place : row.across - 1 - place;
};

/** The same column, off the row's shape alone. */
export const columnIn = ({ across, up }: Pick<PanelRow, 'across' | 'up'>, cell: number): number =>
  cell < across * up ? cell % across : across - 1 - (cell % across);

/** The panel on the other side of a tent, which stands and goes with this one; `null` in a plain row. */
export function mateOf(
  { form, across, up }: Pick<PanelRow, 'form' | 'across' | 'up'>,
  cell: number,
): number | null {
  if (form !== 'tent') return null;
  const perSide = across * up;
  const inSide = cell % perSide;
  const place = inSide % across;
  return (cell < perSide ? perSide : 0) + inSide - place + (across - 1 - place);
}

/** The numbers of the places a row fills. */
export function filledCells(row: Pick<PanelRow, 'form' | 'across' | 'up' | 'out'>): number[] {
  const out = new Set(row.out);
  return Array.from({ length: cellsOf(row) }, (_, cell) => cell).filter((cell) => !out.has(cell));
}

/** A panel's four corners, seen from above, anticlockwise. */
export function panelCorners(
  row: Pick<PanelRow, 'at'>,
  lay: RowLay,
  cell: number,
): readonly GroundPoint[] {
  const a = lay.size.alongM / 2;
  const u = lay.size.upM / 2;
  return (
    [
      [-a, -u],
      [-a, u],
      [a, u],
      [a, -u],
    ] as const
  ).map(([along, up]) => onGround(row.at, cellPoint(lay, cell, along, up)));
}

/** Where a panel's middle stands, seen from above. */
export const panelMiddle = (row: Pick<PanelRow, 'at'>, lay: RowLay, cell: number): GroundPoint =>
  onGround(row.at, cellPoint(lay, cell));

/** A row's whole table, seen from above: its four corners, anticlockwise. */
export function rowCorners(row: Pick<PanelRow, 'at'>, lay: RowLay): readonly GroundPoint[] {
  const side = lay.sides[0] as RowSide;
  const flat = Math.hypot(side.along.east, side.along.north) || 1;
  const along = { east: side.along.east / flat, north: side.along.north / flat };
  const back = { east: along.north, north: -along.east };
  // `back` points up the tilt: turned so when the row's own way says otherwise.
  const sign = back.east * side.up.east + back.north * side.up.north >= 0 ? 1 : -1;
  const w = (lay.wideM * flat) / 2;
  const d = (lay.deepM / 2) * sign;
  const corner = (a: number, b: number): GroundPoint => ({
    east: row.at.east + along.east * a + back.east * b,
    north: row.at.north + along.north * a + back.north * b,
  });
  return [corner(-w, -d), corner(-w, d), corner(w, d), corner(w, -d)];
}

/**
 * How high a panel's middle stands over the surface under it, straight up: its low edge's height, and
 * what the tilt adds.
 */
export function panelUpM(lowM: number, lay: RowLay, cell: number, ground: RowGround): number {
  const out = normalOf(ground);
  const point = cellPoint(lay, cell);
  const square = point.east * out.east + point.north * out.north + point.up * out.up;
  return (lowM + lay.riseM / 2 + square) / Math.max(out.up, 1e-6);
}
