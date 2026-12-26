import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { roofSlopeDeg } from './roof-built';
import { handFaceLowSideOf } from './roof-hand-face-set';
import { handFacesKept } from './roof-hand-faces';
import { type RoofFacts, roofShapeNow } from './roof-levels';
import { alongOn } from './roof-line-cut';
import type { RoofLineFinished, RoofLineRemoved } from './roof-line-hand';
import { nearestAlong, type RoofLine, roofCut, roofLinesOf, segmentsUnder } from './roof-lines';
import { type HandFaceSet, ROOF_HAND_FACES_MAX } from './roof-parts';
import { cornerAfter, innerPoint, pointInside, roofArea } from './roof-shape';
import { sideBearing } from './roof-slope-way';

/**
 * Lines traced on a roof become its faces: a line
 * finished, a line taken off, a line's end dragged, a face turned by its arrow. Each is one change
 * to the design. The faces are the hand faces the roof keeps, so a saved design is as before.
 */

/** Two faces on the same ground: alike in area, and each holding the other's inner point. */
function sameGround(a: readonly GroundPoint[], b: readonly GroundPoint[]): boolean {
  const [one, two] = [roofArea(a), roofArea(b)];
  return Math.abs(one - two) <= Math.max(one, two) * SAME_SHARE && pointInside(innerPoint(b), a);
}

/** A share of a face's area two faces may differ by and still be one: rounding to the centimetre. */
const SAME_SHARE = 1e-3;

/** The side of `ring` that lies along side `side` of `from`; `null` when none does. */
function sideIn(
  from: readonly GroundPoint[],
  side: number,
  ring: readonly GroundPoint[],
): number | null {
  const a = from[side] as GroundPoint;
  const b = cornerAfter(from, side);
  const found = ring.findIndex(
    (point, i) => alongOn(point, a, b) !== null && alongOn(cornerAfter(ring, i), a, b) !== null,
  );
  return found < 0 ? null : found;
}

/** A low side's way may turn this far, in degrees, and still be the face's low side. */
const LOW_TURN_DEGREES = 20;

/** The side of `ring` that looks the way side `side` of `from` did, within a small turn. */
function sideTurned(
  from: readonly GroundPoint[],
  side: number,
  ring: readonly GroundPoint[],
): number | null {
  const was = sideBearing(from, side);
  const apart = (i: number) => Math.abs(((sideBearing(ring, i) - was + 540) % 360) - 180);
  const best = ring.reduce((pick, _, i) => (apart(i) < apart(pick) ? i : pick), 0);
  return apart(best) <= LOW_TURN_DEGREES ? best : null;
}

/** How each face that stood before is found among the faces now. */
type Match =
  /** On the same ground: lines added elsewhere left it as it was. */
  | 'same'
  /** On the ground it most covers: a line's end moved, or a line taken off, changed its shape. */
  | 'cover';

/**
 * For each face now, the face that stood before it stands for; `undefined` for a new one. Lines
 * added elsewhere leave a face on the same ground (`same`). A line moved or taken off changes its
 * shape (`cover`): a face that stood before stands for the face now that holds its middle — the
 * nearest where one holds two — and else for one whose middle it holds; each stands for one face
 * now at most.
 */
function wereOf(
  before: readonly HandFaceSet[],
  rings: readonly (readonly GroundPoint[])[],
  match: Match,
): (HandFaceSet | undefined)[] {
  if (match === 'same') {
    return rings.map((corners) => before.find((face) => sameGround(face.corners, corners)));
  }
  const were: (HandFaceSet | undefined)[] = rings.map(() => undefined);
  const taken = new Set<HandFaceSet>();
  const middles = rings.map(innerPoint);
  /** Each pair that holds, nearest middles first, taken while both are free. */
  const pass = (holds: (face: HandFaceSet, ring: number) => boolean) => {
    const pairs = rings.flatMap((_, ring) =>
      before.flatMap((face) => {
        if (!holds(face, ring)) return [];
        const a = innerPoint(face.corners);
        const b = middles[ring] as GroundPoint;
        return [{ face, ring, far: Math.hypot(a.east - b.east, a.north - b.north) }];
      }),
    );
    pairs.sort((x, y) => x.far - y.far);
    for (const { face, ring } of pairs) {
      if (were[ring] !== undefined || taken.has(face)) continue;
      were[ring] = face;
      taken.add(face);
    }
  };
  pass((face, ring) => pointInside(innerPoint(face.corners), rings[ring] as GroundPoint[]));
  pass((face, ring) => pointInside(middles[ring] as GroundPoint, face.corners));
  return were;
}

/**
 * The faces an outline and its lines make, each face that stood before keeping what it held — its
 * slope and its low side; a new one starts with the roof's slope and the low side the studio picks.
 */
function facesFrom(
  roof: Roof,
  rings: readonly (readonly GroundPoint[])[],
  facts: RoofFacts,
  latitude: number,
  match: Match = 'same',
): HandFaceSet[] {
  const were = wereOf(handFacesKept(roof), rings, match);
  return rings.map((corners, i) => {
    const was = were[i];
    const low =
      was === undefined
        ? null
        : (sideIn(was.corners, was.lowSide, corners) ??
          (match === 'cover' ? sideTurned(was.corners, was.lowSide, corners) : null));
    if (was !== undefined && low !== null) return { corners, slope: was.slope, lowSide: low };
    return {
      corners,
      slope: { degrees: roofSlopeDeg(roof, facts), setBy: 'system' },
      lowSide: handFaceLowSideOf(roof.corners, corners, latitude),
    };
  });
}

/** The design with roof `index` standing in these faces: a roof of any shape. */
function withFaces(
  document: StudioDocument,
  index: number,
  faces: readonly HandFaceSet[],
): StudioDocument {
  const roof = document.roofs[index] as Roof;
  const shape = { ...roof.shape, is: 'any', setBy: 'person', faces } as const;
  return {
    ...document,
    roofs: document.roofs.map((each, i) => (i === index ? { ...roof, shape } : each)),
  };
}

/** Two sets of faces alike: each face of one stands on the ground of one of the other. */
const alike = (a: readonly (readonly GroundPoint[])[], b: readonly HandFaceSet[]) =>
  a.length === b.length && a.every((ring) => b.some((face) => sameGround(face.corners, ring)));

/**
 * A line finished on roof `index`, with the lines traced before it this time that met nothing yet.
 * Where they close an area the roof is cut, as one change; else the line waits, loose. A roof cut
 * past its most faces is refused.
 */
export function roofLineFinished(
  document: StudioDocument,
  index: number,
  line: RoofLine,
  loose: readonly RoofLine[],
  facts: RoofFacts,
  latitude: number,
): RoofLineFinished {
  const roof = document.roofs[index];
  const traced = [...loose, line];
  if (roof === undefined || line.length < 2) return { kind: 'loose', loose: traced };
  const lines = [...roofLinesOf(roof), ...traced];
  const cut = roofCut(roof.corners, lines);
  const kept = roofLinesOf(roof).length;
  const stillLoose = cut.loose.filter((at) => at >= kept).map((at) => lines[at] as RoofLine);
  if (cut.faces.length < 2 || alike(cut.faces, handFacesKept(roof))) {
    return { kind: 'loose', loose: traced };
  }
  if (cut.faces.length > ROOF_HAND_FACES_MAX) return { kind: 'refused', refusal: 'too_many_faces' };
  const faces = facesFrom(roof, cut.faces, facts, latitude);
  return { kind: 'cut', document: withFaces(document, index, faces), loose: stillLoose };
}

/**
 * Line `line` of roof `index` taken off, with the lines that ended on it: the faces either side of it become
 * one. With no line left that cuts it the roof stands as what it is made of starts: the shape was the
 * lines' alone.
 */
export function roofLineRemoved(
  document: StudioDocument,
  index: number,
  line: number,
  facts: RoofFacts,
  latitude: number,
): RoofLineRemoved {
  const roof = document.roofs[index];
  const lines = roof === undefined ? [] : roofLinesOf(roof);
  if (roof === undefined || lines[line] === undefined) {
    return { document, shape: null, others: false };
  }
  const cut = roofCut(
    roof.corners,
    lines.filter((_, at) => at !== line),
  );
  const others = cut.loose.length > 0;
  if (cut.faces.length < 2) {
    const { shape: _drawn, ...bare } = roof;
    const roofs = document.roofs.map((each, i) => (i === index ? bare : each));
    return { document: { ...document, roofs }, shape: roofShapeNow(bare, facts), others };
  }
  const faces = facesFrom(roof, cut.faces, facts, latitude, 'cover');
  return { document: withFaces(document, index, faces), shape: null, others };
}

/**
 * Line `line` of roof `index` with one end dragged toward `to`: the end slides along the edge or
 * the line it sits on, the nearest place to `to`. `null` where the line would no longer cut the
 * roof as it does — a drag past where it meets.
 */
export function roofLineEndMoved(
  document: StudioDocument,
  index: number,
  line: number,
  end: 0 | 1,
  to: GroundPoint,
  facts: RoofFacts,
  latitude: number,
): StudioDocument | null {
  const roof = document.roofs[index];
  const lines = roof === undefined ? [] : roofLinesOf(roof);
  const held = lines[line];
  if (roof === undefined || held === undefined) return null;
  const at = (end === 0 ? held[0] : held.at(-1)) as GroundPoint;
  const others = lines.filter((_, k) => k !== line);
  const along = segmentsUnder(roof.corners, others, at);
  const placed = nearestAlong(along, to);
  if (placed === null) return null;
  const moved = end === 0 ? [placed, ...held.slice(1)] : [...held.slice(0, -1), placed];
  // The moved line keeps its place among the lines, so the faces come back in their order.
  const cut = roofCut(
    roof.corners,
    lines.map((each, k) => (k === line ? moved : each)),
  );
  if (cut.loose.length > 0 || cut.faces.length !== handFacesKept(roof).length) return null;
  return withFaces(document, index, facesFrom(roof, cut.faces, facts, latitude, 'cover'));
}

/**
 * A tap on a face's arrow: it turns to go down to its next side, the next that looks another way —
 * a side cut in two by a corner of another face still looks one way. Who set it is the person.
 */
export function handFaceTurned(
  document: StudioDocument,
  index: number,
  face: number,
): StudioDocument {
  const roof = document.roofs[index];
  const faces = roof === undefined ? [] : handFacesKept(roof);
  const held = faces[face];
  if (roof === undefined || held === undefined) return document;
  const count = held.corners.length;
  const now = sideBearing(held.corners, held.lowSide);
  let next = held.lowSide;
  for (let step = 1; step < count; step++) {
    const side = (held.lowSide + step) % count;
    if (Math.abs(((sideBearing(held.corners, side) - now + 540) % 360) - 180) > 1) {
      next = side;
      break;
    }
  }
  const turned = faces.map((each, at) => (at === face ? { ...each, lowSide: next } : each));
  return withFaces(document, index, turned);
}

export type { RoofLineFinished, RoofLineRefusal } from './roof-line-hand';
