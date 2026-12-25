import type { Roof, RoofEdgeTrust } from './document';
import type { GroundPoint } from './ground';
import { roofCurvesOf } from './roof-curves';
import { roofCornersMoved } from './roof-line-follow';
import { ROOF_CURVE_SIDES_MIN, type RoofCurve } from './roof-parts';
import { circleThrough, cornersFrom, turnAbout } from './roof-round-fit';
import { between, CORNER_GAP_M } from './roof-shape';
import { roofSidePut, roofSideTaken } from './roof-sides';

/**
 * A round side's corners put on its true arc: as many as keep its straight pieces near it, so its
 * area, its walls and its setback are the round roof's own, never a few straight sides'.
 */

/** How far a straight piece may stand off the arc, in metres: a circle 9 m across has 28 pieces. */
const ARC_OFF_M = 0.03;
/** No piece is shorter: closer corners are refused, and a save keeps each only to the centimetre. */
const PIECE_MIN_M = CORNER_GAP_M + 0.02;

/** An arc on the ground: from the angle `start` about its centre, `sweep` radians on; a circle's is a whole turn. */
export interface Arc {
  readonly centre: GroundPoint;
  readonly radius: number;
  readonly start: number;
  readonly sweep: number;
}

const angleOf = (centre: GroundPoint, at: GroundPoint) =>
  Math.atan2(at.north - centre.north, at.east - centre.east);

const onArc = ({ centre, radius, start, sweep }: Arc, share: number): GroundPoint => ({
  east: centre.east + radius * Math.cos(start + sweep * share),
  north: centre.north + radius * Math.sin(start + sweep * share),
});

/** How far a point stands off the line from `a` to `b`: to its left, or below 0 to its right. */
export function offChord(a: GroundPoint, b: GroundPoint, at: GroundPoint): number {
  const chord = between(a, b) || 1;
  const across =
    (b.east - a.east) * (at.north - a.north) - (b.north - a.north) * (at.east - a.east);
  return across / chord;
}

/** The arc from `a` to `b` whose middle stands `off` the line between them, on the side its sign says. */
export function arcOver(a: GroundPoint, b: GroundPoint, off: number): Arc {
  const chord = between(a, b);
  const high = Math.abs(off);
  const radius = (chord * chord) / (8 * high) + high / 2;
  const centreOff = (radius - high) * Math.sign(off);
  const centre = {
    east: (a.east + b.east) / 2 + ((b.north - a.north) / chord) * centreOff,
    north: (a.north + b.north) / 2 - ((b.east - a.east) / chord) * centreOff,
  };
  const short = turnAbout(centre, a, b);
  const arc = { centre, radius, start: angleOf(centre, a), sweep: short };
  // The short way round where it passes the side asked for; else the long way.
  const passes = Math.sign(offChord(a, b, onArc(arc, 0.5))) === Math.sign(off);
  return passes ? arc : { ...arc, sweep: short - Math.sign(short) * 2 * Math.PI };
}

/** The arc a round side's corners lie on, through its two ends; a circle's, all round; `null` for corners in a line. */
export function arcOfCurve(roof: Roof, curve: RoofCurve): Arc | null {
  const full = curve.sides === roof.corners.length;
  const points = cornersFrom(roof.corners, curve.from, curve.sides + 1);
  const circle = circleThrough(full ? points.slice(0, -1) : points);
  if (circle === null) return null;
  const { centre, radius } = circle;
  const sweep = points
    .slice(1)
    .reduce((sum, to, i) => sum + turnAbout(centre, points[i] as GroundPoint, to), 0);
  const [a, b] = [points[0] as GroundPoint, points.at(-1) as GroundPoint];
  if (full)
    return { centre, radius, start: angleOf(centre, a), sweep: Math.sign(sweep) * 2 * Math.PI };
  // Turning left, an arc bulges to the right of the line between its ends.
  return arcOver(a, b, -Math.sign(sweep) * radius * (1 - Math.cos(sweep / 2)));
}

/**
 * How many pieces an arc is drawn in: enough to keep each near it, an even count where no limit below
 * changes it, so a corner stands at its middle. Never fewer than `least`, unless they would be too short, nor more than `most`.
 */
export function arcPieces(arc: Arc, least: number, most: number): number {
  const turn = Math.abs(arc.sweep);
  const near = 2 * Math.acos(Math.max(0, 1 - ARC_OFF_M / arc.radius));
  const short = 2 * Math.asin(Math.min(1, PIECE_MIN_M / 2 / arc.radius));
  const wanted = Math.max(2 * Math.ceil(turn / near / 2), least);
  const fits = Math.max(Math.floor(turn / short), ROOF_CURVE_SIDES_MIN);
  return Math.min(wanted, fits, most);
}

/**
 * Where each old corner of a round side falls among its new ones, first to last, by how far along it stands:
 * a line drawn to a corner keeps its place on the arc.
 */
function placesAmong(points: readonly GroundPoint[], pieces: number): number[] {
  const along = [0];
  points.slice(1).forEach((to, i) => {
    along.push((along[i] as number) + between(points[i] as GroundPoint, to));
  });
  const sides = points.length - 1;
  const whole = along[sides] as number;
  // With room for all, each old corner has a place of its own; with fewer pieces some go, never the first.
  const roomy = pieces >= sides;
  const places = [0];
  for (let k = 1; k < sides; k++) {
    const last = places[k - 1] as number;
    const least = roomy ? last + 1 : Math.max(last, 1);
    const most = roomy ? pieces - (sides - k) : pieces;
    const wanted = Math.round(((along[k] as number) / whole) * pieces);
    places.push(Math.min(Math.max(wanted, least), most));
  }
  return [...places, pieces];
}

/** Side `side` split into equal pieces, its corners still on its line; into none, its first corner goes. */
function inPieces(roof: Roof, side: number, pieces: number): Roof {
  if (pieces === 0) return roofSideTaken(roof, side);
  const [from, to] = cornersFrom(roof.corners, side, 2) as [GroundPoint, GroundPoint];
  let next = roof;
  // From its far end back, so the piece still to split keeps its number.
  for (let k = pieces - 1; k > 0; k--) {
    const share = k / pieces;
    next = roofSidePut(next, side, {
      east: from.east + (to.east - from.east) * share,
      north: from.north + (to.north - from.north) * share,
    });
  }
  return next;
}

/** A roof with its round side in `pieces` sides, each keeping what the side it came from held; every curve counted anew. */
function repieced(roof: Roof, curve: RoofCurve, pieces: number): Roof {
  const count = roof.corners.length;
  const points = cornersFrom(roof.corners, curve.from, curve.sides + 1);
  const places = placesAmong(points, pieces);
  const piecesOn = roof.corners.map((_, i) => {
    const k = (i - curve.from + count) % count;
    return k < curve.sides ? (places[k + 1] as number) - (places[k] as number) : 1;
  });
  // From the last side back, so the sides still to do keep their numbers.
  const split = piecesOn.reduceRight((next, on, side) => inPieces(next, side, on), roof);
  const curves = roofCurvesOf(roof).map((each) => ({
    from: piecesOn.slice(0, each.from).reduce((sum, on) => sum + on, 0),
    sides: each.from === curve.from ? pieces : each.sides,
  }));
  return { ...split, curves };
}

/**
 * A roof whose round side is drawn on an arc in `pieces` pieces, the lines on the roof following. Its two
 * ends stay; a circle has none. A length held on one of its sides no longer holds: each is traced again.
 */
export function curveOnArc(roof: Roof, curve: RoofCurve, arc: Arc, pieces: number): Roof {
  const ready = repieced(roof, curve, pieces);
  const which = roofCurvesOf(roof).findIndex((each) => each.from === curve.from);
  const from = ready.curves?.[which]?.from ?? curve.from;
  const count = ready.corners.length;
  const full = pieces === count;
  const placeOf = (i: number) => (i - from + count) % count;
  const corners = ready.corners.map((corner, i) => {
    const at = placeOf(i);
    return at < pieces && (full || at > 0) ? onArc(arc, at / pieces) : corner;
  });
  const edges = ready.edges.map(
    (trust, i): RoofEdgeTrust => (placeOf(i) < pieces ? 'traced' : trust),
  );
  return { ...roofCornersMoved(ready, corners), edges };
}
