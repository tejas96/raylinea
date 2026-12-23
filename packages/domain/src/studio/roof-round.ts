import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { roofCurvesOf } from './roof-curves';
import { roofCornersMoved } from './roof-line-follow';
import type { RoofCurve } from './roof-parts';
import { reshaped } from './roof-reshape';
import { circleThrough, cornersFrom, roundRunOf, turnAbout } from './roof-round-fit';

/** A round side pulled flatter than this, in metres, is a straight side again. */
export const ROUND_FLAT_M = 0.05;

import { between, distanceToSegment, ROOF_CORNERS_MIN } from './roof-shape';

/**
 * A round side (the pencil plan's 4.4): the person taps along a curve and closes the
 * roof as before; where five taps in a row or more lie on one circle the line after the close
 * offers Round, and nothing is made round by itself. A round side is one thing: one length, one
 * handle at its middle (more round, less round; pulled flat it is a straight side), one wall and
 * one setback. Its corners stay the roof's shape, and the mark says which sides are the curve.
 */

/** The round side a roof could be offered: a run on one circle not yet marked; `null` with none. */
export function roundOfferOf(roof: Roof): RoofCurve | null {
  if (roofCurvesOf(roof).length > 0) return null;
  return roundRunOf(roof.corners);
}

/** Round: the sides of the run are one curve, as one change. The corners stay as tapped. */
export function roofMadeRound(
  document: StudioDocument,
  index: number,
  curve: RoofCurve,
): StudioDocument {
  const roof = document.roofs[index];
  if (roof === undefined) return document;
  const curves = [...roofCurvesOf(roof), curve];
  const made = { ...roof, curves };
  if (roofCurvesOf(made).length !== curves.length) return document;
  return { ...document, roofs: document.roofs.map((each, i) => (i === index ? made : each)) };
}

/** A curve's corners, its first to its last. */
export function curveCorners(roof: Roof, curve: RoofCurve): GroundPoint[] {
  return cornersFrom(roof.corners, curve.from, curve.sides + 1);
}

/** A curve all round the roof: a circle, its first corner its last. */
export const curveFull = (roof: Roof, curve: RoofCurve) => curve.sides === roof.corners.length;

/** What a round side shows: its length along it — or a circle's width across — and its middle. */
export interface CurveView {
  readonly curve: RoofCurve;
  /** The length along the curve, in metres; a circle's is its width across. */
  readonly metres: number;
  readonly full: boolean;
  /** Its middle on the curve, where its one handle stands and its length is said. */
  readonly middle: GroundPoint;
}

export function curveViewOf(roof: Roof, curve: RoofCurve): CurveView {
  const points = curveCorners(roof, curve);
  const full = curveFull(roof, curve);
  const along = points
    .slice(1)
    .reduce((sum, to, i) => sum + between(points[i] as GroundPoint, to), 0);
  const circle = circleThrough(full ? points.slice(0, -1) : points);
  const metres = full && circle !== null ? 2 * circle.radius : along;
  // The point halfway along it.
  let left = along / 2;
  let middle = points[0] as GroundPoint;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1] as GroundPoint, points[i] as GroundPoint];
    const step = between(a, b);
    if (left <= step) {
      const share = step === 0 ? 0 : left / step;
      middle = {
        east: a.east + (b.east - a.east) * share,
        north: a.north + (b.north - a.north) * share,
      };
      break;
    }
    left -= step;
  }
  return { curve, metres, full, middle };
}

/**
 * A round side's handle dragged to `to`: the curve takes the arc through its two ends whose middle
 * stands as far off the chord as `to` does — more round, or less. Pulled within 5 cm of the chord
 * it is a straight side again: its corners between go, and with them the mark. A circle has no
 * chord, and no handle.
 */
export function roofCurveBent(
  document: StudioDocument,
  index: number,
  curve: RoofCurve,
  to: GroundPoint,
  /** While its handle is in hand it stays round, at its flattest: it is made straight when let go. */
  inHand = false,
): StudioDocument {
  const roof = document.roofs[index];
  if (roof === undefined || curveFull(roof, curve)) return document;
  const points = curveCorners(roof, curve);
  const a = points[0] as GroundPoint;
  const b = points.at(-1) as GroundPoint;
  const chord = between(a, b);
  if (chord === 0) return document;
  // Which side of the chord the curve bulges to now, and how far `to` stands off it that way.
  const normal = { east: -(b.north - a.north) / chord, north: (b.east - a.east) / chord };
  const sideOf = (point: GroundPoint) =>
    (point.east - a.east) * normal.east + (point.north - a.north) * normal.north;
  const bulge = Math.sign(sideOf(curveViewOf(roof, curve).middle)) || 1;
  const pulled = Math.max(0, sideOf(to) * bulge);
  const others = roof.curves?.filter(
    (each) => each.from !== curve.from || each.sides !== curve.sides,
  );
  const flat = pulled < ROUND_FLAT_M || distanceToSegment(to, a, b) < ROUND_FLAT_M;
  if (flat && !inHand && straightens(roof, curve)) {
    return withRoof(document, index, straightened(roof, curve, others));
  }
  const sagitta = flat ? ROUND_FLAT_M : pulled;
  const radius = (chord * chord) / (8 * sagitta) + sagitta / 2;
  const centreOff = radius - sagitta;
  const middle = { east: (a.east + b.east) / 2, north: (a.north + b.north) / 2 };
  const centre = {
    east: middle.east - normal.east * centreOff * bulge,
    north: middle.north - normal.north * centreOff * bulge,
  };
  const start = Math.atan2(a.north - centre.north, a.east - centre.east);
  const sweep = turnAround(centre, radius, a, b, bulge, normal);
  const arc = points.map((point, i) => {
    if (i === 0 || i === points.length - 1) return point;
    const angle = start + (sweep * i) / curve.sides;
    return {
      east: centre.east + radius * Math.cos(angle),
      north: centre.north + radius * Math.sin(angle),
    };
  });
  const corners = roof.corners.map((corner, i) => {
    const at = (i - curve.from + roof.corners.length) % roof.corners.length;
    return at > 0 && at < curve.sides ? (arc[at] as GroundPoint) : corner;
  });
  // A length held on a side of the curve no longer holds once it is bent: each is traced again.
  const sides = new Set(sidesWith(roof, curve.from));
  const edges = roof.edges.map((trust, i) => (sides.has(i) ? 'traced' : trust));
  return withRoof(document, index, { ...roofCornersMoved(roof, corners), edges });
}

/** The angle swept from `a` to `b` about `centre`, the way that passes the bulge's side. */
function turnAround(
  centre: GroundPoint,
  radius: number,
  a: GroundPoint,
  b: GroundPoint,
  bulge: number,
  normal: GroundPoint,
): number {
  const short = turnAbout(centre, a, b);
  // The middle of the short way round: on the bulge's side, it is the way; else the long way.
  const half = Math.atan2(a.north - centre.north, a.east - centre.east) + short / 2;
  const probe = {
    east: centre.east + radius * Math.cos(half),
    north: centre.north + radius * Math.sin(half),
  };
  const mid = { east: (a.east + b.east) / 2, north: (a.north + b.north) / 2 };
  const side = (probe.east - mid.east) * normal.east + (probe.north - mid.north) * normal.north;
  return Math.sign(side) === bulge ? short : short - Math.sign(short) * 2 * Math.PI;
}

/**
 * A round side let go at its flattest — pulled onto its chord while in hand — is a straight side;
 * any other stays as it was bent.
 */
export function roofCurveSettled(
  document: StudioDocument,
  index: number,
  curve: number,
): StudioDocument {
  const roof = document.roofs[index];
  const held = roof === undefined ? undefined : roofCurvesOf(roof)[curve];
  if (roof === undefined || held === undefined || !straightens(roof, held)) return document;
  const points = curveCorners(roof, held);
  const [a, b] = [points[0] as GroundPoint, points.at(-1) as GroundPoint];
  const off = distanceToSegment(curveViewOf(roof, held).middle, a, b);
  if (off > ROUND_FLAT_M * FLATTEST_SHARE) return document;
  const others = roof.curves?.filter(
    (each) => each.from !== held.from || each.sides !== held.sides,
  );
  return withRoof(document, index, straightened(roof, held, others));
}

/**
 * A round side can be made straight while the roof keeps three corners: a circle never, nor a D
 * whose every corner is on its curve — that one stays at its flattest.
 */
const straightens = (roof: Roof, curve: RoofCurve) =>
  !curveFull(roof, curve) && roof.corners.length - (curve.sides - 1) >= ROOF_CORNERS_MIN;

/** A round side within this share past its flattest was pulled flat. */
const FLATTEST_SHARE = 1.05;

/** The roof with a round side made one straight side: its corners between go, and its mark. */
function straightened(
  roof: Roof,
  curve: RoofCurve,
  others: readonly RoofCurve[] | undefined,
): Roof {
  const count = roof.corners.length;
  const inner = new Set(
    Array.from({ length: curve.sides - 1 }, (_, i) => (curve.from + 1 + i) % count),
  );
  const corners = roof.corners.filter((_, i) => !inner.has(i));
  const shaped = reshaped(roof, corners, [roof]);
  // The straight side keeps what its round side held — its wall, its setback — as one side.
  const at = curve.from - [...inner].filter((i) => i < curve.from).length;
  const held = roof.sides?.length === count ? roof.sides[curve.from] : undefined;
  const sides =
    held === undefined
      ? shaped.sides
      : corners.map((_, i) => (i === at ? held : (shaped.sides?.[i] ?? {})));
  const kept = sides === undefined ? shaped : { ...shaped, sides };
  // The other curves keep their sides, counted again past the corners that went.
  const moved = (others ?? []).map((each) => {
    const gone = [...inner].filter((i) => i < each.from).length;
    return { ...each, from: each.from - gone };
  });
  return moved.length === 0 ? kept : { ...kept, curves: moved };
}

const withRoof = (document: StudioDocument, index: number, roof: Roof): StudioDocument => ({
  ...document,
  roofs: document.roofs.map((each, i) => (i === index ? roof : each)),
});

/** Each corner of a roof shows its dot, but one inside a round side, which is one thing. */
export function cornersShownOf(roof: Roof): boolean[] {
  // A circle has no ends: none of its corners shows; a curve's two ends do.
  const inner = new Set(
    roofCurvesOf(roof).flatMap((curve) =>
      sidesWith(roof, curve.from).slice(curveFull(roof, curve) ? 0 : 1),
    ),
  );
  return roof.corners.map((_, i) => !inner.has(i));
}

/** The sides that are one with `side`: its curve's, or itself alone. */
export function sidesWith(roof: Roof, side: number): readonly number[] {
  const count = roof.corners.length;
  const curve = roofCurvesOf(roof).find((each) => (side - each.from + count) % count < each.sides);
  if (curve === undefined) return [side];
  return Array.from({ length: curve.sides }, (_, i) => (curve.from + i) % count);
}

export { roundRunOf } from './roof-round-fit';
