import type { Roof } from './document';
import type { GroundPoint } from './ground';
import { alongOn, same } from './roof-line-cut';
import type { HandFaceSet } from './roof-parts';
import { cornerAfter } from './roof-shape';

/**
 * Lines follow the outline (the pencil plan's 4.3): when a corner of the outline
 * moves, the lines on it move with it, and the faces they make stay the roof's.
 */

/**
 * A point of the outline or a face, sent where the outline's corners went: a corner of the
 * outline with it, a point on an edge of it the same share along that edge, any other in place.
 */
function followed(
  before: readonly GroundPoint[],
  after: readonly GroundPoint[],
  point: GroundPoint,
): GroundPoint {
  const corner = before.findIndex((each) => same(each, point));
  if (corner >= 0) return after[corner] ?? point;
  for (let i = 0; i < before.length; i++) {
    const from = before[i] as GroundPoint;
    const to = cornerAfter(before, i);
    const along = alongOn(point, from, to);
    if (along === null) continue;
    const newFrom = after[i] as GroundPoint;
    const newTo = cornerAfter(after, i);
    return {
      east: newFrom.east + (newTo.east - newFrom.east) * along,
      north: newFrom.north + (newTo.north - newFrom.north) * along,
    };
  }
  return point;
}

/** A face's ring with each corner of the outline that lies inside one of its sides put in. */
function withOutlineCorners(
  ring: readonly GroundPoint[],
  outline: readonly GroundPoint[],
): GroundPoint[] {
  return ring.flatMap((from, i) => {
    const to = cornerAfter(ring, i);
    const on = outline
      .map((corner) => ({ corner, along: alongOn(corner, from, to) }))
      .filter(
        (each): each is { corner: GroundPoint; along: number } =>
          each.along !== null && !same(each.corner, from) && !same(each.corner, to),
      )
      .sort((a, b) => a.along - b.along)
      .map((each) => each.corner);
    return [from, ...on];
  });
}

/**
 * The faces of a roof whose outline's corners moved, one or more, its corner count the same: the
 * lines on a moved corner, or along an edge it moved, move with it; a line's point inside the roof
 * stays. A corner added on a face's side is put in that side first, so the face follows it out.
 */
export function facesFollowing(
  before: readonly GroundPoint[],
  after: readonly GroundPoint[],
  faces: readonly HandFaceSet[],
): HandFaceSet[] {
  if (before.length !== after.length) return [...faces];
  return faces.map((face) => {
    const ring = withOutlineCorners(face.corners, before);
    // A side split by a corner put in keeps the face's low side on its first half.
    const low = ring.findIndex((point) => same(point, face.corners[face.lowSide] as GroundPoint));
    return {
      ...face,
      corners: ring.map((point) => followed(before, after, point)),
      lowSide: low < 0 ? face.lowSide : low,
    };
  });
}

/** A roof with its corners moved to `corners`, its count the same, and its faces with them. */
export function roofCornersMoved(roof: Roof, corners: readonly GroundPoint[]): Roof {
  const faces = roof.shape?.faces;
  if (roof.shape === undefined || faces === undefined || faces.length === 0) {
    return { ...roof, corners };
  }
  const shape = { ...roof.shape, faces: facesFollowing(roof.corners, corners, faces) };
  return { ...roof, corners, shape };
}
