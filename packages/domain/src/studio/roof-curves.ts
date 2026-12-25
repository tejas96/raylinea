import type { Roof } from './document';
import { ROOF_CURVE_SIDES_MIN, type RoofCurve } from './roof-parts';

/**
 * A roof's round sides as a reader takes them:
 * the corners stay the roof's shape, and the mark says which sides are one curve. Every reader
 * accepts the mark before any studio writes it. A mark that no longer fits the corners — one an
 * older studio left as it changed them — reads as none, and the corners stand as they are.
 */

/** The sides a curve covers, counted round the corners. */
const coveredBy = (curve: RoofCurve, count: number) =>
  Array.from({ length: curve.sides }, (_, i) => (curve.from + i) % count);

/** The curves that fit the roof's corners: each in range, none over another. */
export function roofCurvesOf(roof: Roof): readonly RoofCurve[] {
  const curves = roof.curves ?? [];
  const count = roof.corners.length;
  const fits = curves.every(
    (curve) =>
      Number.isInteger(curve.from) &&
      Number.isInteger(curve.sides) &&
      curve.from >= 0 &&
      curve.from < count &&
      curve.sides >= ROOF_CURVE_SIDES_MIN &&
      curve.sides <= count,
  );
  if (!fits) return [];
  const covered = curves.flatMap((curve) => coveredBy(curve, count));
  return new Set(covered).size === covered.length ? curves : [];
}

/** A curve all round the roof: a circle, its first corner its last. */
export const curveFull = (roof: Roof, curve: RoofCurve) => curve.sides === roof.corners.length;

/** The curve of a roof that is one circle; `null` for any other roof. */
export function circleOf(roof: Roof): RoofCurve | null {
  return roofCurvesOf(roof).find((curve) => curveFull(roof, curve)) ?? null;
}

/**
 * The curves once a corner is added on side `edge`: a curve after it moves on one; a curve the
 * side belongs to is no longer one curve, and goes (its corners stay).
 */
export function curvesWithCorner(roof: Roof, edge: number): readonly RoofCurve[] | undefined {
  const count = roof.corners.length;
  const curves = roofCurvesOf(roof);
  if (roof.curves === undefined) return undefined;
  return curves
    .filter((curve) => !coveredBy(curve, count).includes(edge))
    .map((curve) => (curve.from > edge ? { ...curve, from: curve.from + 1 } : curve));
}

/**
 * The curves once corner `corner` is removed: a curve after it moves back one; a curve the
 * corner starts or ends a side of goes (its other corners stay).
 */
export function curvesWithoutCorner(roof: Roof, corner: number): readonly RoofCurve[] | undefined {
  const count = roof.corners.length;
  const before = (corner - 1 + count) % count;
  if (roof.curves === undefined) return undefined;
  return roofCurvesOf(roof)
    .filter((curve) => {
      const sides = coveredBy(curve, count);
      return !sides.includes(corner) && !sides.includes(before);
    })
    .map((curve) => (curve.from > corner ? { ...curve, from: curve.from - 1 } : curve));
}
