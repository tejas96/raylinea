import type { GroundPoint } from './ground';
import { rowSurfaceOf } from './panel-stand';
import { upOn } from './roof-cuts';
import type { ModelPoint, RoofScene } from './roof-scene';
import type { SteelFloor } from './steel';
import { dot3, minus3, type V3 } from './steel-maker';
import type { P2 } from './steel-maker-input';
import { gridBetween, gridOf, type SideGrid, sideMeasureOf } from './steel-maker-roof-site';

/**
 * The lines a tap on a sheet roof sets, as the 3D draws them: the
 * purlins a line of screws gives, each along the eave at its spacing up the slope from the line
 * tapped; a rib or a lap tapped, up the slope through it, and with their spacing known the ribs or
 * laps beside it. Each line runs across its side and is cut at the side's outline. They are read in
 * the side's own measure, the one the maker lays rails by, so a line drawn is a line it lays on.
 */

/** A line a tap set, on the roof: `tapped` is the one the finger gave; the rest repeat from it. */
export interface SteelTapLine {
  readonly a: ModelPoint;
  readonly b: ModelPoint;
  readonly tapped: boolean;
}

/**
 * The lines a floor's tap gives on one roof, where the line tapped lies (for "You tapped here") and,
 * where the lines repeat, the spacing from it to the next as the 3D writes it.
 */
export interface SteelTapGrid {
  readonly lines: readonly SteelTapLine[];
  readonly tapped: ModelPoint | null;
  readonly apart: {
    readonly a: ModelPoint;
    readonly b: ModelPoint;
    readonly metres: number;
  } | null;
}

/** What the lines are drawn from: the floor's purlins, its ribs, or its laps. */
export type SteelTapLines = 'purlins' | 'ribs' | 'laps';

/** A roof the size of a factory's draws only the line tapped past this many: the rest would be a smear. */
const LINES_MOST = 400;
const EPSILON = 1e-6;

/** A side of a roof in its own measure: where its eave starts, its two ways, and its outline. */
interface Side {
  readonly origin: V3;
  readonly along: V3;
  readonly up: V3;
  /** The outline, each corner as far along the eave and up the slope. */
  readonly ring: readonly P2[];
}

const pointOf = (side: Side, s: number, u: number): ModelPoint => ({
  east: side.origin[0] + side.along[0] * s + side.up[0] * u,
  north: side.origin[1] + side.along[1] * s + side.up[1] * u,
  up: side.origin[2] + side.along[2] * s + side.up[2] * u,
});

/** Each side of roof `roof`: its faces, or its outline at its top where it is drawn flat. */
function sidesOf(
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  corners: readonly GroundPoint[],
  roof: number,
) {
  const ring = corners.map((c): P2 => [c.east, c.north]);
  const faces = scene.faces.filter((face) => face.roof === roof);
  const topM = scene.levels[roof]?.topM ?? 0;
  const outlines: (readonly V3[])[] =
    faces.length === 0
      ? [corners.map((c): V3 => [c.east, c.north, topM])]
      : faces.map((face) => face.corners.map((c): V3 => [c.east, c.north, c.up]));
  return outlines.map((outline, i): Side => {
    const measure = sideMeasureOf(faces[i] ?? null, ring);
    // A side drawn flat measures from the outline's first edge, at the roof's top.
    const origin: V3 =
      faces[i] === undefined ? [measure.origin[0], measure.origin[1], topM] : measure.origin;
    const at = (p: V3): P2 => {
      const d = minus3(p, origin);
      return [dot3(d, measure.along), dot3(d, measure.up)];
    };
    return { origin, along: measure.along, up: measure.up, ring: outline.map(at) };
  });
}

/**
 * Where a line of the side's measure crosses its outline, as pieces inside it: `way` 1 for a line
 * along the eave (`value` up the slope), 0 for one up the slope (`value` along the eave).
 */
function piecesOf(ring: readonly P2[], way: 0 | 1, value: number): [number, number][] {
  const other = way === 1 ? 0 : 1;
  const hits: number[] = [];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length] as P2;
    const [lo, hi] = a[way] < b[way] ? [a, b] : [b, a];
    // Half open, so a corner on the line counts once.
    if (value < lo[way] || value >= hi[way] || hi[way] - lo[way] < EPSILON) return;
    const t = (value - lo[way]) / (hi[way] - lo[way]);
    hits.push(lo[other] + (hi[other] - lo[other]) * t);
  });
  hits.sort((p, q) => p - q);
  const pieces: [number, number][] = [];
  for (let i = 0; i + 1 < hits.length; i += 2)
    pieces.push([hits[i] as number, hits[i + 1] as number]);
  return pieces;
}

/** A grid's lines across one side, and from the line tapped to the next its spacing. */
function gridOn(side: Side, grid: SideGrid, way: 0 | 1, alone: boolean): SteelTapGrid {
  const values = side.ring.map((p) => p[way]);
  const [lo, hi] = [Math.min(...values), Math.max(...values)];
  const all = alone ? [grid.from] : gridBetween(grid, lo, hi);
  const places = all.length > LINES_MOST ? [grid.from] : all;
  // `value` across the grid, `at` along a line: as the side's measure, along the eave first.
  const point = (value: number, at: number) =>
    way === 1 ? pointOf(side, at, value) : pointOf(side, value, at);
  const lines = places.flatMap((value) =>
    piecesOf(side.ring, way, value).map(([from, to]) => ({
      a: point(value, from),
      b: point(value, to),
      tapped: Math.abs(value - grid.from) < EPSILON,
    })),
  );
  const first = piecesOf(side.ring, way, grid.from)[0];
  if (first === undefined) return { lines, tapped: null, apart: null };
  const middle = (first[0] + first[1]) / 2;
  const tapped = point(grid.from, middle);
  const next = grid.at === undefined ? grid.from + grid.every : null;
  const apart =
    alone || next === null || !(grid.every > 0) || next > hi
      ? null
      : { a: tapped, b: point(next, middle), metres: grid.every };
  return { lines, tapped, apart };
}

/** A rib or a lap tapped, and their spacing where it is known, as a grid along the eave of its side. */
function alongGrid(side: Side, at: GroundPoint, upM: number, every: number | undefined): SideGrid {
  const from = dot3(minus3([at.east, at.north, upM], side.origin), side.along);
  return { every: every ?? 0, from };
}

const NO_GRID: SteelTapGrid = { lines: [], tapped: null, apart: null };

/**
 * The lines roof `roof`'s floor gives for `kind`: the purlins on every side of it, from the line of
 * screws tapped; a rib or a lap on the side it was tapped on, and those beside it at their spacing.
 * None where the floor does not say.
 */
export function steelTapLinesOf(
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  corners: readonly GroundPoint[],
  roof: number,
  floor: SteelFloor | undefined,
  kind: SteelTapLines,
): SteelTapGrid {
  if (floor === undefined || corners.length < 3) return NO_GRID;
  const sides = sidesOf(scene, corners, roof);
  if (kind === 'purlins') {
    const grid = gridOf(floor.lowBars);
    if (grid === null) return NO_GRID;
    const each = sides.map((side) => gridOn(side, grid, 1, false));
    const shown = each.find((one) => one.tapped !== null) ?? NO_GRID;
    const lines = each.flatMap((one) => one.lines);
    // A spacing set on its slider with no line of screws tapped runs from the eave: no line there is
    // the finger's, as its sheet says ("Not tapped yet").
    if (grid.from > 0) return { lines, tapped: shown.tapped, apart: shown.apart };
    return {
      lines: lines.map((line) => ({ ...line, tapped: false })),
      tapped: null,
      apart: shown.apart,
    };
  }
  const at = kind === 'ribs' ? floor.ribAt : floor.lapAt;
  if (at === undefined) return NO_GRID;
  const surface = rowSurfaceOf(scene, roof, at);
  const side = sides[surface.side ?? 0];
  if (side === undefined) return NO_GRID;
  const upM = upOn(surface.deck, at);
  const every = kind === 'ribs' ? floor.ribM?.metres : floor.lapEveryM?.metres;
  const grid = gridOn(side, alongGrid(side, at, upM, every), 0, every === undefined || every <= 0);
  // A rib or a lap is a point the finger gave: "You tapped here" stands on it.
  return { ...grid, tapped: { ...at, up: upM } };
}
