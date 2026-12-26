import type { GroundPoint } from './ground';
import { facesHeightAt, planeOf, upOn } from './roof-cuts';
import type { BuiltFace } from './roof-faces';
import type { ModelPoint, RoofRimmed, SceneWall } from './roof-scene';
import { pointInside, roofMiddle } from './roof-shape';
import { farFrom } from './roof-sight';

/**
 * Where a sloped roof's walls meet its roof: the walls stand inside the overhang, up
 * to the roof's low edge; above that edge, every side of their line rises on until it meets the
 * faces over it — a gable's end, a mansard's steep lower slope, the strip under an eave, a raised
 * eave. Split where the faces over it change, each piece's top follows its one face, so a ridge or
 * a valley is met at its point. Nothing between the walls and the roof is left open.
 */

/** A share or a height this small is none; a point this close to an edge lies on it. */
const SAME = 1e-6;

const pointAt = (from: GroundPoint, to: GroundPoint, share: number): GroundPoint => ({
  east: from.east + (to.east - from.east) * share,
  north: from.north + (to.north - from.north) * share,
});

/** Where `from`–`to` crosses `a`–`b`, as a share along `from`–`to`; `null` where it does not. */
function crossingShare(
  from: GroundPoint,
  to: GroundPoint,
  a: GroundPoint,
  b: GroundPoint,
): number | null {
  const run = { east: to.east - from.east, north: to.north - from.north };
  const other = { east: b.east - a.east, north: b.north - a.north };
  const turn = run.east * other.north - run.north * other.east;
  if (Math.abs(turn) < SAME) return null;
  const gap = { east: a.east - from.east, north: a.north - from.north };
  const share = (gap.east * other.north - gap.north * other.east) / turn;
  const onOther = (gap.east * run.north - gap.north * run.east) / turn;
  return share > 0 && share < 1 && onOther >= -SAME && onOther <= 1 + SAME ? share : null;
}

/** The share along `from`–`to` of a point that lies on it, else `null`. */
function shareOn(from: GroundPoint, to: GroundPoint, point: GroundPoint): number | null {
  const run = { east: to.east - from.east, north: to.north - from.north };
  const span = run.east * run.east + run.north * run.north;
  if (span === 0 || farFrom(point, from, to) > SAME) return null;
  const share =
    ((point.east - from.east) * run.east + (point.north - from.north) * run.north) / span;
  return share > 0 && share < 1 ? share : null;
}

/** Where along a side the faces over it change: each face edge it crosses, each corner on it. */
function breaksAlong(
  from: GroundPoint,
  to: GroundPoint,
  faces: readonly BuiltFace[],
): readonly number[] {
  const shares = [0, 1];
  for (const face of faces) {
    face.corners.forEach((corner, i) => {
      const next = face.corners[(i + 1) % face.corners.length] as GroundPoint;
      const crossing = crossingShare(from, to, corner, next);
      if (crossing !== null) shares.push(crossing);
      const on = shareOn(from, to, corner);
      if (on !== null) shares.push(on);
    });
  }
  return [...new Set(shares)].sort((a, b) => a - b);
}

/** A ring's sides, each from a corner to the next. */
const sidesOf = (ring: readonly GroundPoint[]) =>
  ring.map((corner, i) => [corner, ring[(i + 1) % ring.length] as GroundPoint] as const);

/** The point lies on one of the ring's sides. */
const onSides = (ring: readonly GroundPoint[], point: GroundPoint) =>
  sidesOf(ring).some(([from, to]) => farFrom(point, from, to) < SAME);

/**
 * The face over a point: the one it lies in, or on the edge of, never in one of its holes;
 * `undefined` off every face.
 */
function faceOver(faces: readonly BuiltFace[], point: GroundPoint): BuiltFace | undefined {
  return faces.find(
    (face) =>
      (pointInside(point, face.corners) || onSides(face.corners, point)) &&
      !(face.holes ?? []).some((hole) => pointInside(point, hole) && !onSides(hole, point)),
  );
}

/**
 * The walls over the walls' line, from the roof's low edge (`footM`) up to its faces, whose heights
 * are counted from that edge. Each ring is one line the walls stand on.
 */
export function wallsToRoof(
  roof: number,
  footM: number,
  rings: readonly (readonly GroundPoint[])[],
  faces: readonly BuiltFace[],
): SceneWall[] {
  return rings.flatMap((ring) =>
    ring.flatMap((from, i) => {
      const to = ring[(i + 1) % ring.length] as GroundPoint;
      const shares = breaksAlong(from, to, faces);
      return shares.slice(1).flatMap((end, k): SceneWall[] => {
        const start = shares[k] as number;
        if (end - start < SAME) return [];
        const face = faceOver(faces, pointAt(from, to, (start + end) / 2));
        if (face === undefined) return [];
        const plane = planeOf(face.corners);
        const low = pointAt(from, to, start);
        const high = pointAt(from, to, end);
        const lowUp = Math.max(0, upOn(plane, low));
        const highUp = Math.max(0, upOn(plane, high));
        if (lowUp < SAME && highUp < SAME) return [];
        return [
          {
            roof,
            kind: 'end',
            from: low,
            to: high,
            footM,
            fromTopM: footM + lowUp,
            toTopM: footM + highUp,
          },
        ];
      });
    }),
  );
}

/**
 * A roof's outline as its top stands over it, side by side: on its faces, whose heights are counted from
 * `eaveM`, and level where it has none. Also how high the top stands over the outline's middle.
 */
export function rimOf(
  ring: readonly GroundPoint[],
  eaveM: number,
  faces: readonly BuiltFace[],
): Pick<RoofRimmed, 'rim' | 'middleM'> {
  const rim = sidesOf(ring).map(([from, to]) => {
    const shares = breaksAlong(from, to, faces);
    const points = shares.slice(1).flatMap((end, k): ModelPoint[] => {
      const start = shares[k] as number;
      const face = faceOver(faces, pointAt(from, to, (start + end) / 2));
      const plane = face === undefined ? null : planeOf(face.corners);
      return [start, end].map((share) => {
        const at = pointAt(from, to, share);
        return { ...at, up: eaveM + (plane === null ? 0 : upOn(plane, at)) };
      });
    });
    return points.filter((point, k) => !sameSpot(point, points[k - 1]));
  });
  return { rim, middleM: eaveM + (facesHeightAt(faces, roofMiddle(ring)) ?? 0) };
}

/** Two points of the model at one place, at one height. */
const sameSpot = (a: ModelPoint, b: ModelPoint | undefined) =>
  b !== undefined &&
  Math.hypot(a.east - b.east, a.north - b.north) < SAME &&
  Math.abs(a.up - b.up) < SAME;
