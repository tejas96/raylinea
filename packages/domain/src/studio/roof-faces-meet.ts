import { sideBearing } from './compass';
import type { GroundPoint } from './ground';
import {
  type FaceToMeet,
  type HeightsSaid,
  heightsSaid,
  type SharedPoints,
  sharedPoints,
} from './roof-faces-points';
import { faceSidesOnOutline } from './roof-hand-faces';
import { type FittedPlane, planeThrough } from './roof-heights-plane';
import { ROOF_LINE_SAME_M } from './roof-line-cut';
import { cornerAfter, distanceToSegment } from './roof-shape';

/**
 * Where the faces of one roof drawn by hand meet: at
 * one height. Each face keeps its own slope. A corner two faces share stands at the mean of what
 * each of them says there — what a face whose slope a person set says, where one does: that face
 * stands at exactly that slope, and two such faces that disagree stand apart, a step the person
 * asked for. A face's low side on the outline
 * stays at the roof's low edge; a face whose low side is inside the roof starts where the faces
 * round it reach it; a face with no side on the outline takes the plane through the heights round
 * it. Each face's slope and the way it goes down are then read back from its corners. A face
 * traced off its true line bends by a few centimetres rather than stand apart from the next: an
 * exact flat face for each is, for a hip traced by hand, only the all-flat roof. Faces that do not
 * fit — one of them turned to go down another way — are never bent to: each keeps its own plane, and
 * the roof steps between them.
 */

const RADIANS = Math.PI / 180;
const FULL_TURN = 360;
/**
 * How far off its true place a line is traced at the most, in metres from above: the faces beside it
 * meet all the same. Farther off, the faces do not fit.
 */
const TRACED_OFF_M = 0.5;
/** A face that meets the others keeps at least this share of its slope. */
const SLOPE_KEPT = 0.5;
/** A climb below this for each metre in is flat. */
const FLAT_RISE = 1e-6;
/** Two faces whose shared side lies farther apart than this stand a step apart there, in metres. */
const STEP_M = 0.02;

/** A face as it stands: its corners — with every corner of another face on its edges — and their heights. */
export interface MetFace {
  readonly corners: readonly GroundPoint[];
  /** The height of each corner above the roof's low edge, in metres. */
  readonly heights: readonly number[];
  /** Its slope as built, in degrees. */
  readonly slopeDeg: number;
  /** The way it goes down, in degrees clockwise from north. */
  readonly downDeg: number;
  /** For each of its sides, where it stands beside the next face: at its height, over it or under it. */
  readonly steps: readonly FaceStep[];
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

/** The two ends of a face's low side. */
function lowEnds({ corners, lowSide }: FaceToMeet): readonly [GroundPoint, GroundPoint] {
  const side = lowSide % corners.length;
  return [corners[side] as GroundPoint, cornerAfter(corners, side)];
}

/** The faces as they stand: each corner's height, and each face's own heights where it says them. */
interface Standing {
  readonly heights: readonly (readonly number[])[];
  readonly own: readonly (readonly number[] | null)[];
}

/** The faces of one kind, by their places. */
const ofKind = (kinds: readonly Kind[], kind: Kind): number[] =>
  kinds.flatMap((each, i) => (each === kind ? [i] : []));

/**
 * A low side inside the roof starts where the faces round it reach it, else at the low edge. A
 * face may rest on another that rests on a third: each round lifts it one face further, until
 * none moves.
 */
function sayRaised(
  faces: readonly FaceToMeet[],
  { pointOf }: SharedPoints,
  kinds: readonly Kind[],
  said: HeightsSaid,
  say: (face: number, foot: number) => void,
) {
  const raised = ofKind(kinds, 'raised');
  const footOf = (i: number) => {
    const ends = lowEnds(faces[i] as FaceToMeet)
      .map((end) => said.at(pointOf(end), i))
      .filter((up): up is number => up !== undefined);
    return ends.length === 0 ? 0 : ends.reduce((sum, up) => sum + up, 0) / ends.length;
  };
  let feet = raised.map(() => 0);
  for (let round = 0; round <= raised.length; round++) {
    said.unsay(raised);
    for (const [at, i] of raised.entries()) say(i, feet[at] as number);
    const next = raised.map(footOf);
    if (next.every((foot, at) => Math.abs(foot - (feet[at] as number)) < 1e-9)) break;
    feet = next;
  }
}

/** A face with no side on the outline takes the plane through what is known round it. */
function sayFree({ rings, ids }: SharedPoints, kinds: readonly Kind[], said: HeightsSaid) {
  for (const i of ofKind(kinds, 'free')) {
    const corners = (rings[i] as readonly GroundPoint[]).map((point, k) => {
      const id = (ids[i] as readonly number[])[k] as number;
      return { point, id, up: said.at(id) };
    });
    const known = corners.flatMap(({ point, up }) => (up === undefined ? [] : [{ point, up }]));
    const plane = planeThrough(known);
    const level = known.reduce((sum, each) => sum + each.up, 0) / (known.length || 1);
    for (const { point, id, up } of corners)
      if (up === undefined) said.say(i, id, plane?.at(point) ?? level);
  }
}

/** The faces standing so that they meet, but those `apart`, which stand on their own planes. */
function standing(
  faces: readonly FaceToMeet[],
  shared: SharedPoints,
  kinds: readonly Kind[],
  apart: ReadonlySet<number>,
): Standing {
  const { rings, ids } = shared;
  const said = heightsSaid(faces, apart);
  const idsOf = (face: number) => ids[face] as readonly number[];
  const ringOf = (face: number) => rings[face] as readonly GroundPoint[];
  /** Each face's own heights, where it says them: its foot, then its slope in from its low side. */
  const own: (readonly number[] | null)[] = faces.map(() => null);
  const say = (face: number, foot: number) => {
    const shape = faces[face] as FaceToMeet;
    const rise = Math.tan(shape.slopeDeg * RADIANS);
    const ups = ringOf(face).map((point) => foot + rise * inFrom(shape, point));
    own[face] = ups;
    for (const [k, up] of ups.entries()) said.say(face, idsOf(face)[k] as number, up);
  };
  // A low side on the outline is the roof's low edge.
  const eaves = ofKind(kinds, 'eave');
  for (const i of eaves) {
    const [from, to] = lowEnds(faces[i] as FaceToMeet);
    for (const [k, point] of ringOf(i).entries()) {
      if (distanceToSegment(point, from, to) <= ROOF_LINE_SAME_M)
        said.holdLow(i, idsOf(i)[k] as number);
    }
  }
  for (const i of eaves) say(i, 0);
  sayRaised(faces, shared, kinds, said, say);
  sayFree(shared, kinds, said);
  const heights = faces.map((face, i) => {
    const mine = own[i] ?? null;
    if (mine !== null && (face.byPerson || apart.has(i))) return mine;
    return idsOf(i).map((id) => said.at(id) ?? 0);
  });
  return { heights, own };
}

/** The plane a face stands on, through its corners at their heights. */
const planeUnder = (ring: readonly GroundPoint[], heights: readonly number[]): FittedPlane | null =>
  planeThrough(ring.map((point, k) => ({ point, up: heights[k] as number })));

/**
 * How far a face is bent by the faces it meets, as a share of what it may be: past 1 it stands apart.
 * Bent: its corners no longer lie on one plane, or it lost more than half its slope. A face lifted to
 * meet a steeper one is not: it stays flat, at the slope that meets it.
 */
function bentOf(face: FaceToMeet, ring: readonly GroundPoint[], heights: readonly number[]) {
  const rise = Math.tan(face.slopeDeg * RADIANS);
  const plane = planeUnder(ring, heights);
  if (plane === null || rise < FLAT_RISE) return 0;
  const off = ring.map((point, k) => Math.abs((heights[k] as number) - plane.at(point)));
  const kept = Math.max(FLAT_RISE, Math.hypot(plane.east, plane.north));
  // A line traced off its place moves the corners on it by what the slope climbs there.
  return Math.max(Math.max(...off) / (TRACED_OFF_M * rise), (rise * SLOPE_KEPT) / kept);
}

/** Where a side stands beside the next face's; over it where the two cross along it. */
type FaceStep = 'met' | 'over' | 'under';

const stepOf = (fromM: number, toM: number): FaceStep => {
  if (Math.max(fromM, toM) > STEP_M) return 'over';
  return Math.min(fromM, toM) < -STEP_M ? 'under' : 'met';
};

/** For each face, how each of its sides stands beside the face it meets there. */
function stepsOf(heights: Standing['heights'], ids: SharedPoints['ids']): FaceStep[][] {
  const sidesOf = (face: number) => {
    const ring = ids[face] as readonly number[];
    const ups = heights[face] as readonly number[];
    return ring.map((from, k) => {
      const next = (k + 1) % ring.length;
      return {
        from,
        to: ring[next] as number,
        fromUp: ups[k] as number,
        toUp: ups[next] as number,
      };
    });
  };
  const all = ids.map((_, face) => sidesOf(face));
  return all.map((sides, face) =>
    sides.map((side) => {
      const beside = all
        .flatMap((others, other) => (other === face ? [] : others))
        .map((next): FaceStep => {
          if (next.from === side.to && next.to === side.from) {
            return stepOf(side.fromUp - next.toUp, side.toUp - next.fromUp);
          }
          // Two faces may be drawn the same way round, or each its own.
          if (next.from !== side.from || next.to !== side.to) return 'met';
          return stepOf(side.fromUp - next.fromUp, side.toUp - next.toUp);
        });
      return beside.find((step) => step !== 'met') ?? 'met';
    }),
  );
}

/** The faces of one roof standing so that they meet: each face's corners, heights and slope. */
export function facesMet(outline: readonly GroundPoint[], faces: readonly FaceToMeet[]): MetFace[] {
  const shared = sharedPoints(faces);
  const kinds = faces.map((face): Kind => {
    const along = faceSidesOnOutline(outline, face.corners);
    if (along.includes(face.lowSide % face.corners.length)) return 'eave';
    return along.length === 0 && !face.byPerson ? 'free' : 'raised';
  });
  // The face bent most stands apart, and the rest meet without it, until none is bent.
  const apart = new Set<number>();
  let now = standing(faces, shared, kinds, apart);
  for (let round = 0; round < faces.length; round++) {
    const { heights } = now;
    // A face that stands on its own plane is bent by none, nor is one that only takes the heights round it.
    const bent = faces.map((face, i) =>
      face.byPerson || apart.has(i) || kinds[i] === 'free'
        ? 0
        : bentOf(face, shared.rings[i] as readonly GroundPoint[], heights[i] as readonly number[]),
    );
    const worst = bent.indexOf(Math.max(...bent));
    if ((bent[worst] ?? 0) <= 1) break;
    apart.add(worst);
    now = standing(faces, shared, kinds, apart);
  }
  const steps = stepsOf(now.heights, shared.ids);
  return faces.map((face, i) => {
    const ring = shared.rings[i] as readonly GroundPoint[];
    const heights = now.heights[i] as readonly number[];
    const mine = now.own[i] ?? null;
    const asSaid =
      mine !== null && heights.every((up, k) => Math.abs(up - (mine[k] as number)) < 1e-9);
    const plane = planeUnder(ring, heights);
    const steep = plane === null ? 0 : Math.hypot(plane.east, plane.north);
    // A face that stands as it says goes down across its low side, at its own slope exactly; so
    // does a flat one, out of its own ground.
    const way =
      asSaid || plane === null || steep < 1e-6
        ? sideBearing(face.corners, face.lowSide % face.corners.length)
        : Math.atan2(-plane.east, -plane.north) / RADIANS;
    return {
      corners: ring,
      heights,
      slopeDeg: asSaid ? face.slopeDeg : Math.atan(steep) / RADIANS,
      downDeg: (way + FULL_TURN) % FULL_TURN,
      steps: steps[i] ?? [],
    };
  });
}
