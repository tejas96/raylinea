import earcut from 'earcut';
import { MM_PER_M } from '../format/measurement';
import type { GroundPoint } from './ground';
import type { ModelPoint, SceneFace, ScenePrism, SceneWall } from './roof-scene';
import { twiceSignedArea } from './roof-shape';
import type { SteelSize } from './steel';
import type { V3 } from './steel-maker';
import { sectionOutlineOf } from './steel-outline';

/**
 * Shapes as triangles, for the files that another program opens: a point is east, north and up, in metres, and a
 * triangle runs anticlockwise as seen from outside.
 */

export type Triangle = readonly [number, number, number];

export interface Solid {
  readonly points: readonly V3[];
  /** Each corner by its place in `points`. */
  readonly triangles: readonly Triangle[];
}

type Ring = readonly GroundPoint[];

const turned = <P extends GroundPoint>(ring: readonly P[], left: boolean): readonly P[] =>
  twiceSignedArea(ring) >= 0 === left ? ring : [...ring].reverse();

const threes = (places: readonly number[]): readonly Triangle[] =>
  Array.from({ length: Math.floor(places.length / 3) }, (_, i) => [
    places[i * 3] as number,
    places[i * 3 + 1] as number,
    places[i * 3 + 2] as number,
  ]);

/** An outline with holes, cut into triangles that run anticlockwise as seen from above. */
function flatTriangles(outer: Ring, holes: readonly Ring[]): readonly Triangle[] {
  const points = [outer, ...holes].flat();
  const starts = holes.map((_, i) =>
    holes.slice(0, i).reduce((sum, hole) => sum + hole.length, outer.length),
  );
  const cut = earcut(
    points.flatMap(({ east, north }) => [east, north]),
    starts,
  );
  return threes(cut).map(([a, b, c]) => {
    const [p, q, r] = [points[a], points[b], points[c]] as [GroundPoint, GroundPoint, GroundPoint];
    return twiceSignedArea([p, q, r]) >= 0 ? [a, b, c] : [a, c, b];
  });
}

const shifted = ([a, b, c]: Triangle, by: number): Triangle => [a + by, b + by, c + by];
const flipped = ([a, b, c]: Triangle): Triangle => [a, c, b];

/** The edges of an upright solid, the way each runs set right, and its corners at a height. */
function roundOf(prism: ScenePrism) {
  const rises = new Map(prism.outer.map((corner, i) => [corner, prism.rise?.[i] ?? 0]));
  const outer = turned(prism.outer, true);
  const holes = prism.holes.map((hole) => turned(hole, false));
  const round = [outer, ...holes].flat();
  const at = (up: number) =>
    round.map((corner): V3 => [corner.east, corner.north, up + (rises.get(corner) ?? 0)]);
  return { outer, holes, at };
}

/** An upright solid without its top: `prismTop` has that, for it may have a colour of its own. */
export function prismSides(prism: ScenePrism): Solid {
  const { outer, holes, at } = roundOf(prism);
  const over = at(0).length;
  let from = 0;
  const walls = [outer, ...holes].flatMap((ring) => {
    const start = from;
    from += ring.length;
    return ring.flatMap((_, i): Triangle[] => {
      const [a, b] = [start + i, start + ((i + 1) % ring.length)];
      return [
        [a, b, b + over],
        [a, b + over, a + over],
      ];
    });
  });
  return {
    points: [...at(prism.footM), ...at(prism.topM)],
    triangles: [...flatTriangles(outer, holes).map(flipped), ...walls],
  };
}

/** The top of an upright solid; `null` where sloped faces are its top. */
export function prismTop(prism: ScenePrism): Solid | null {
  if (prism.top === 'none') return null;
  const { outer, holes, at } = roundOf(prism);
  return { points: at(prism.topM), triangles: flatTriangles(outer, holes) };
}

/** Some solids as one. */
export function solidsJoined(solids: readonly Solid[]): Solid {
  let over = 0;
  const triangles = solids.flatMap((solid) => {
    const from = over;
    over += solid.points.length;
    return solid.triangles.map((each) => shifted(each, from));
  });
  return { points: solids.flatMap(({ points }) => points), triangles };
}

const pointAt = ({ east, north, up }: ModelPoint): V3 => [east, north, up];

/** A sloped face of a roof, as thin as a sheet. */
export function faceSolid({ corners, holes }: Pick<SceneFace, 'corners' | 'holes'>): Solid {
  return {
    points: [corners, ...holes].flat().map(pointAt),
    triangles: flatTriangles(corners, holes),
  };
}

/** A wall that stands between a low edge and a high one, as thin as a sheet. */
export const wallSolid = ({ from, to, footM, fromTopM, toTopM }: SceneWall): Solid => ({
  points: [
    [from.east, from.north, footM],
    [to.east, to.north, footM],
    [to.east, to.north, toTopM],
    [from.east, from.north, fromTopM],
  ],
  triangles: [
    [0, 1, 2],
    [0, 2, 3],
  ],
});

/** An upright solid with its top. */
export function prismWhole(prism: ScenePrism): Solid {
  const { outer, holes } = roundOf(prism);
  const { points, triangles } = prismSides(prism);
  const top = flatTriangles(outer, holes).map((each) => shifted(each, points.length / 2));
  return { points, triangles: [...triangles, ...top] };
}

/** The crown of a tree as one body: its rounds from the lowest up, each ring joined to the next, and closed to a point at each end. */
export function crownSolid(rounds: readonly ScenePrism[]): Solid {
  const rings = [...rounds]
    .sort((a, b) => a.footM - b.footM)
    .map(({ outer, footM, topM }) =>
      turned(outer, true).map(({ east, north }): V3 => [east, north, (footM + topM) / 2]),
    );
  const [first = [], last = []] = [rings[0], rings.at(-1)];
  const sides = first.length;
  const amid = (ring: readonly V3[], up: number): V3 => [
    ring.reduce((sum, [east]) => sum + east, 0) / sides,
    ring.reduce((sum, [, north]) => sum + north, 0) / sides,
    up,
  ];
  const foot = Math.min(...rounds.map(({ footM }) => footM));
  const top = Math.max(...rounds.map(({ topM }) => topM));
  const [under, over] = [rings.length * sides, rings.length * sides + 1];
  const triangles = Array.from({ length: sides }, (_, i): Triangle[] => {
    const next = (i + 1) % sides;
    const highest = (rings.length - 1) * sides;
    const between = rings.slice(1).flatMap((_ring, nth): Triangle[] => {
      const [a, b] = [nth * sides + i, nth * sides + next];
      return [
        [a, b, b + sides],
        [a, b + sides, a + sides],
      ];
    });
    return [[under, next, i], ...between, [over, highest + i, highest + next]];
  }).flat();
  return { points: [...rings.flat(), amid(first, foot), amid(last, top)], triangles };
}

const upright = (outer: Ring, holes: readonly Ring[]): Solid =>
  prismWhole({ roof: 0, part: 'body', top: 'plain', footM: 0, topM: 1, outer, holes });

/** A box one metre each way, from its own corner. */
export const UNIT_BOX: Solid = upright(
  [
    { east: 0, north: 0 },
    { east: 1, north: 0 },
    { east: 1, north: 1 },
    { east: 0, north: 1 },
  ],
  [],
);

/**
 * A bar of a section, one metre long: along the third number of a point, its height up the second. Its open side
 * looks to where the first is less than nothing.
 */
export function sectionSolid(size: SteelSize): Solid {
  const { outer, holes } = sectionOutlineOf(size);
  const ringOf = (points: typeof outer): Ring =>
    points.map(([x, y]) => ({ east: -x / MM_PER_M, north: y / MM_PER_M }));
  return upright(ringOf(outer), holes.map(ringOf));
}
