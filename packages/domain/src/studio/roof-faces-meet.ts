import type { GroundPoint } from './ground';
import { faceSidesOnOutline } from './roof-hand-faces';
import { ROOF_LINE_SAME_M } from './roof-line-cut';
import { cornerAfter, distanceToSegment } from './roof-shape';

/**
 * Where the faces of one roof drawn by hand meet (the pencil plan's 4.2): at
 * one height. Each face keeps its own slope. A corner two faces share stands at the mean of what
 * each of them says there — what a face whose slope a person set says, where one does: that face
 * stands at exactly that slope, and two such faces that disagree stand apart, a step the person
 * asked for. A face's low side on the outline
 * stays at the roof's low edge; a face whose low side is inside the roof starts where the faces
 * round it reach it; a face with no side on the outline takes the plane through the heights round
 * it. Each face's slope and the way it goes down are then read back from its corners. A face
 * traced off its true line bends by a few centimetres rather than stand apart from the next: an
 * exact flat face for each is, for a hip traced by hand, only the all-flat roof.
 */

const RADIANS = Math.PI / 180;
const FULL_TURN = 360;

/** A face as the person drew or traced it. */
export interface FaceToMeet {
  readonly corners: readonly GroundPoint[];
  /** The side it goes down to, side i running from corner i to corner i + 1. */
  readonly lowSide: number;
  readonly slopeDeg: number;
  /** A person set the slope: where faces meet, it wins. */
  readonly byPerson: boolean;
}

/** A face as it stands: its corners — with every corner of another face on its edges — and their heights. */
export interface MetFace {
  readonly corners: readonly GroundPoint[];
  /** The height of each corner above the roof's low edge, in metres. */
  readonly heights: readonly number[];
  /** Its slope as built, in degrees. */
  readonly slopeDeg: number;
  /** The way it goes down, in degrees clockwise from north. */
  readonly downDeg: number;
}

type Kind = 'eave' | 'raised' | 'free';

/** How far a point lies in from a face's low side. */
function inFrom(face: FaceToMeet, point: GroundPoint): number {
  const count = face.corners.length;
  const from = face.corners[face.lowSide % count] as GroundPoint;
  const to = face.corners[(face.lowSide + 1) % count] as GroundPoint;
  const length = Math.hypot(to.east - from.east, to.north - from.north) || 1;
  const cross =
    (to.east - from.east) * (point.north - from.north) -
    (to.north - from.north) * (point.east - from.east);
  return Math.abs(cross) / length;
}

interface Plane {
  readonly at: (point: GroundPoint) => number;
  /** The rise for each metre east, and for each metre north. */
  readonly east: number;
  readonly north: number;
}

/** The plane that fits points with heights best; `null` for fewer than three, or three in a line. */
function planeThrough(points: readonly { point: GroundPoint; up: number }[]): Plane | null {
  const origin = points[0]?.point;
  if (origin === undefined || points.length < 3) return null;
  // The normal equations of up = a + b·x + c·y, x and y measured from the first point.
  const m = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const v = [0, 0, 0];
  for (const { point, up } of points) {
    const row = [1, point.east - origin.east, point.north - origin.north];
    for (let i = 0; i < 3; i++) {
      v[i] = (v[i] as number) + (row[i] as number) * up;
      for (let j = 0; j < 3; j++)
        (m[i] as number[])[j] =
          ((m[i] as number[])[j] as number) + (row[i] as number) * (row[j] as number);
    }
  }
  const det = (q: number[][]) =>
    (q[0]?.[0] as number) *
      ((q[1]?.[1] as number) * (q[2]?.[2] as number) -
        (q[1]?.[2] as number) * (q[2]?.[1] as number)) -
    (q[0]?.[1] as number) *
      ((q[1]?.[0] as number) * (q[2]?.[2] as number) -
        (q[1]?.[2] as number) * (q[2]?.[0] as number)) +
    (q[0]?.[2] as number) *
      ((q[1]?.[0] as number) * (q[2]?.[1] as number) -
        (q[1]?.[1] as number) * (q[2]?.[0] as number));
  const whole = det(m);
  if (Math.abs(whole) < 1e-9) return null;
  const [a, b, c] = [0, 1, 2].map(
    (k) =>
      det(m.map((row, i) => row.map((each, j) => (j === k ? (v[i] as number) : each)))) / whole,
  ) as [number, number, number];
  return {
    at: (point) => a + b * (point.east - origin.east) + c * (point.north - origin.north),
    east: b,
    north: c,
  };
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

/** The faces of one roof standing so that they meet: each face's corners, heights and slope. */
export function facesMet(outline: readonly GroundPoint[], faces: readonly FaceToMeet[]): MetFace[] {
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
  const ids = rings.map((ring) => ring.map(pointOf));
  const kinds = faces.map((face): Kind => {
    const along = faceSidesOnOutline(outline, face.corners);
    if (along.includes(face.lowSide % face.corners.length)) return 'eave';
    return along.length === 0 && !face.byPerson ? 'free' : 'raised';
  });
  const held = new Map<number, number>();
  /** What the faces say at each point, each by its face: a person's faces apart from the studio's. */
  type Said = { face: number; up: number }[];
  const said = new Map<number, { person: Said; system: Said }>();
  const mean = (ups: Said) => ups.reduce((sum, each) => sum + each.up, 0) / ups.length;
  /** A point's height, as the faces but `except` say it. */
  const heightOf = (point: number, except = -1): number | undefined => {
    const fixed = held.get(point);
    if (fixed !== undefined) return fixed;
    const each = said.get(point);
    const person = each?.person.filter((one) => one.face !== except) ?? [];
    const system = each?.system.filter((one) => one.face !== except) ?? [];
    if (person.length > 0) return mean(person);
    return system.length > 0 ? mean(system) : undefined;
  };
  /** Each face's own heights, where it says them: its foot, then its slope in from its low side. */
  const own: (number[] | null)[] = faces.map(() => null);
  const say = (face: number, foot: number) => {
    const shape = faces[face] as FaceToMeet;
    const rise = Math.tan(shape.slopeDeg * RADIANS);
    const ups = (rings[face] as GroundPoint[]).map((point) => foot + rise * inFrom(shape, point));
    own[face] = ups;
    ups.forEach((up, k) => {
      const id = (ids[face] as number[])[k] as number;
      const had = said.get(id) ?? { person: [], system: [] };
      (shape.byPerson ? had.person : had.system).push({ face, up });
      said.set(id, had);
    });
  };
  // A low side on the outline is the roof's low edge.
  faces.forEach((face, i) => {
    if (kinds[i] !== 'eave') return;
    const count = face.corners.length;
    const ends = [face.corners[face.lowSide % count], face.corners[(face.lowSide + 1) % count]];
    (rings[i] as GroundPoint[]).forEach((point, k) => {
      const on =
        distanceToSegment(point, ends[0] as GroundPoint, ends[1] as GroundPoint) <=
        ROOF_LINE_SAME_M;
      if (on) held.set((ids[i] as number[])[k] as number, 0);
    });
  });
  faces.forEach((_, i) => {
    if (kinds[i] === 'eave') say(i, 0);
  });
  // A low side inside the roof starts where the faces round it reach it, else at the low edge. A
  // face may rest on another that rests on a third: each round lifts it one face further, until
  // none moves.
  const raised = faces.flatMap((_, i) => (kinds[i] === 'raised' ? [i] : []));
  const footOf = (i: number) => {
    const face = faces[i] as FaceToMeet;
    const count = face.corners.length;
    const ends = [face.corners[face.lowSide % count], face.corners[(face.lowSide + 1) % count]]
      .map((end) => heightOf(pointOf(end as GroundPoint), i))
      .filter((up): up is number => up !== undefined);
    return ends.length === 0 ? 0 : ends.reduce((sum, up) => sum + up, 0) / ends.length;
  };
  let feet = raised.map(() => 0);
  for (let round = 0; round <= raised.length; round++) {
    for (const each of said.values()) {
      each.person = each.person.filter((one) => !raised.includes(one.face));
      each.system = each.system.filter((one) => !raised.includes(one.face));
    }
    for (const [at, i] of raised.entries()) say(i, feet[at] as number);
    const next = raised.map(footOf);
    if (next.every((foot, at) => Math.abs(foot - (feet[at] as number)) < 1e-9)) break;
    feet = next;
  }
  // A face with no side on the outline takes the plane through what is known round it.
  faces.forEach((_, i) => {
    if (kinds[i] !== 'free') return;
    const ring = rings[i] as GroundPoint[];
    const known = ring.flatMap((point, k) => {
      const up = heightOf((ids[i] as number[])[k] as number);
      return up === undefined ? [] : [{ point, up }];
    });
    const plane = planeThrough(known);
    const level =
      known.length === 0 ? 0 : known.reduce((sum, each) => sum + each.up, 0) / known.length;
    ring.forEach((point, k) => {
      const id = (ids[i] as number[])[k] as number;
      if (heightOf(id) === undefined)
        said.set(id, { person: [], system: [{ face: i, up: plane?.at(point) ?? level }] });
    });
  });
  return rings.map((ring, i) => {
    const face = faces[i] as FaceToMeet;
    const mine = own[i] ?? null;
    const heights =
      face.byPerson && mine !== null ? mine : (ids[i] as number[]).map((id) => heightOf(id) ?? 0);
    const asSaid =
      mine !== null && heights.every((up, k) => Math.abs(up - (mine[k] as number)) < 1e-9);
    const plane = planeThrough(ring.map((point, k) => ({ point, up: heights[k] as number })));
    const steep = plane === null ? 0 : Math.hypot(plane.east, plane.north);
    const count = face.corners.length;
    const from = face.corners[face.lowSide % count] as GroundPoint;
    const to = face.corners[(face.lowSide + 1) % count] as GroundPoint;
    // Flat, it goes down across its low side, out of its own ground.
    const lowWay = Math.atan2(to.north - from.north, -(to.east - from.east)) / RADIANS;
    // A face that stands as it says goes down across its low side, at its own slope exactly.
    const way =
      asSaid || plane === null || steep < 1e-6
        ? lowWay
        : Math.atan2(-plane.east, -plane.north) / RADIANS;
    return {
      corners: ring,
      heights,
      slopeDeg: asSaid ? face.slopeDeg : Math.atan(steep) / RADIANS,
      downDeg: (way + FULL_TURN) % FULL_TURN,
    };
  });
}
