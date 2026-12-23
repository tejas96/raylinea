import earcut from 'earcut';
import type { GroundPoint } from './ground';
import { outlineCorners } from './outline-corners';
import type { FloorShape, GroundShape } from './panel-layout';
import { insideRings } from './panel-quads';
import type { WayGrid } from './panel-way-grid';
import { ringArea } from './wavefront-lines';

/**
 * The floor a person gets to, as clean shapes to draw: the squares' own edge walked
 * round once, each step of it cut to its middle and its straight sides made straight again.
 */

/** The four ways along a square's edge, each the last one turned to the left. */
const WAYS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;
/** The edge's small steps go: a point this share of a square off its line is no corner. */
const NO_CORNER_SHARE = 0.7;

/** Above nothing: the ring goes round the floor, which is on its left. Below: round a hole in it. */
const turnOf = (ring: readonly GroundPoint[]): number =>
  ringArea(ring.map(({ east, north }) => ({ x: east, y: north })));

type Squares = Pick<WayGrid, 'cols' | 'rows' | 'stepM' | 'west' | 'south'>;

/** The edge's pieces by the corner each starts from: the floor is on the left of every one. */
function piecesOf({ cols, rows }: Squares, seen: Uint8Array): Map<number, number[]> {
  const pieces = new Map<number, number[]>();
  const floor = (c: number, r: number) =>
    c >= 0 && c < cols && r >= 0 && r < rows && seen[r * cols + c] === 1;
  const add = (c: number, r: number, way: number) => {
    const from = r * (cols + 1) + c;
    const held = pieces.get(from);
    if (held === undefined) pieces.set(from, [way]);
    else held.push(way);
  };
  for (let i = 0; i < seen.length; i++) {
    if (seen[i] !== 1) continue;
    const [c, r] = [i % cols, Math.floor(i / cols)];
    if (!floor(c, r - 1)) add(c, r, 0);
    if (!floor(c + 1, r)) add(c + 1, r, 1);
    if (!floor(c, r + 1)) add(c + 1, r + 1, 2);
    if (!floor(c - 1, r)) add(c, r + 1, WAYS.length - 1);
  }
  return pieces;
}

/** One way round, from the middle of each piece to the next: two squares that only touch stay apart. */
function ringFrom(grid: Squares, pieces: Map<number, number[]>, start: number): GroundPoint[] {
  const { cols, stepM, west, south } = grid;
  const ring: GroundPoint[] = [];
  let [at, way] = [start, pieces.get(start)?.[0] ?? 0];
  for (let held = pieces.get(at); held !== undefined && held.length > 0; held = pieces.get(at)) {
    const turns = [way + 1, way, way + WAYS.length - 1].map((each) => each % WAYS.length);
    way = turns.find((each) => held.includes(each)) ?? (held[0] as number);
    held.splice(held.indexOf(way), 1);
    const [across, up] = WAYS[way] as (typeof WAYS)[number];
    const [c, r] = [at % (cols + 1), Math.floor(at / (cols + 1))];
    ring.push({
      east: west + (c + across / 2 - 0.5) * stepM,
      north: south + (r + up / 2 - 0.5) * stepM,
    });
    at = (r + up) * (cols + 1) + c + across;
  }
  return ring;
}

/** A shape cut into triangles, here beside the page: on a big roof, with a hole for every table, it takes a while. */
function trianglesOf(outer: readonly GroundPoint[], holes: readonly (readonly GroundPoint[])[]) {
  const starts = holes.map((_, i) =>
    holes.slice(0, i).reduce((sum, hole) => sum + hole.length, outer.length),
  );
  const places = [outer, ...holes].flat().flatMap(({ east, north }) => [east, north]);
  return earcut(places, starts);
}

/** Some squares of a grid, as shapes with the holes in them. */
export function outlinesOf(grid: Squares, on: Uint8Array): readonly GroundShape[] {
  const pieces = piecesOf(grid, on);
  const rings: GroundPoint[][] = [];
  for (const [start, held] of pieces) {
    while (held.length > 0) rings.push(ringFrom(grid, pieces, start));
  }
  const clean = rings.map((ring) => outlineCorners(ring, grid.stepM * NO_CORNER_SHARE));
  const outers = clean.filter((ring) => turnOf(ring) > 0);
  const holes = clean.filter((ring) => turnOf(ring) < 0);
  return outers.map((outer) => ({
    outer,
    holes: holes.filter((hole) => insideRings(hole[0] as GroundPoint, [outer])),
  }));
}

/** The squares a person gets to, as shapes to draw. */
export const floorOf = (grid: Squares, seen: Uint8Array): readonly FloorShape[] =>
  outlinesOf(grid, seen).map((shape) => ({
    ...shape,
    triangles: trianglesOf(shape.outer, shape.holes),
  }));
