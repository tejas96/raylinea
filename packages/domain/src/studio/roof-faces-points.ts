import type { GroundPoint } from './ground';
import { ROOF_LINE_SAME_M } from './roof-line-cut';
import { cornerAfter, distanceToSegment } from './roof-shape';

/**
 * The corners the faces of one roof share, and what each face says of a corner's height
 * (`roof-faces-meet.ts`).
 */

/** A face as the person drew or traced it. */
export interface FaceToMeet {
  readonly corners: readonly GroundPoint[];
  /** The side it goes down to, side i running from corner i to corner i + 1. */
  readonly lowSide: number;
  readonly slopeDeg: number;
  /** A person set the slope: where faces meet, it wins. */
  readonly byPerson: boolean;
}

/** A face's ring with every corner of another face that lies on one of its sides put in. */
function withCornersOn(
  ring: readonly GroundPoint[],
  others: readonly (readonly GroundPoint[])[],
): GroundPoint[] {
  const points = others.flat();
  return ring.flatMap((from, i) => {
    const to = cornerAfter(ring, i);
    const span = Math.hypot(to.east - from.east, to.north - from.north) || 1;
    const along = (point: GroundPoint) =>
      ((point.east - from.east) * (to.east - from.east) +
        (point.north - from.north) * (to.north - from.north)) /
      span ** 2;
    const on = points
      .filter((point) => {
        const share = along(point);
        return (
          share * span > ROOF_LINE_SAME_M &&
          (1 - share) * span > ROOF_LINE_SAME_M &&
          distanceToSegment(point, from, to) <= ROOF_LINE_SAME_M
        );
      })
      .sort((a, b) => along(a) - along(b))
      .filter(
        (point, k, list) =>
          k === 0 ||
          Math.hypot(
            point.east - (list[k - 1] as GroundPoint).east,
            point.north - (list[k - 1] as GroundPoint).north,
          ) > ROOF_LINE_SAME_M,
      );
    return [from, ...on];
  });
}

/** The faces' rings on one set of points, by number: a corner two faces share is one point. */
export interface SharedPoints {
  readonly rings: readonly (readonly GroundPoint[])[];
  readonly ids: readonly (readonly number[])[];
  readonly pointOf: (at: GroundPoint) => number;
}

export function sharedPoints(faces: readonly FaceToMeet[]): SharedPoints {
  const points: GroundPoint[] = [];
  const pointOf = (at: GroundPoint) => {
    const found = points.findIndex(
      (point) => Math.hypot(point.east - at.east, point.north - at.north) <= ROOF_LINE_SAME_M,
    );
    if (found >= 0) return found;
    points.push(at);
    return points.length - 1;
  };
  const rings = faces.map((face, i) =>
    withCornersOn(
      face.corners,
      faces.filter((_, j) => j !== i).map((other) => other.corners),
    ),
  );
  return { rings, ids: rings.map((ring) => ring.map(pointOf)), pointOf };
}

/** What the faces say at each point, and the height the point stands at by them. */
export interface HeightsSaid {
  /** Face `face` keeps a point at the roof's low edge: it lies on its low side, on the outline. */
  readonly holdLow: (face: number, point: number) => void;
  readonly say: (face: number, point: number, up: number) => void;
  /** What these faces said is taken back: they say it again from another foot. */
  readonly unsay: (faces: readonly number[]) => void;
  /** A point's height, as the faces but `except` say it; `undefined` where none does. */
  readonly at: (point: number, except?: number) => number | undefined;
}

/**
 * What the faces say, with nothing said yet. The faces `apart` stand by themselves: what they say
 * counts for no other. Where faces differ a person's count alone, and of those that count, the mean.
 */
export function heightsSaid(faces: readonly FaceToMeet[], apart: ReadonlySet<number>): HeightsSaid {
  const low = new Map<number, number[]>();
  const said = new Map<number, { readonly face: number; readonly up: number }[]>();
  return {
    holdLow: (face, point) => low.set(point, [...(low.get(point) ?? []), face]),
    say: (face, point, up) => said.set(point, [...(said.get(point) ?? []), { face, up }]),
    unsay: (again) => {
      for (const [point, each] of said) {
        said.set(
          point,
          each.filter((one) => !again.includes(one.face)),
        );
      }
    },
    at: (point, except = -1) => {
      if (low.get(point)?.some((face) => !apart.has(face))) return 0;
      const each = (said.get(point) ?? []).filter(
        (one) => one.face !== except && !apart.has(one.face),
      );
      const person = each.filter((one) => faces[one.face]?.byPerson === true);
      const counted = person.length > 0 ? person : each;
      if (counted.length === 0) return undefined;
      return counted.reduce((sum, one) => sum + one.up, 0) / counted.length;
    },
  };
}
