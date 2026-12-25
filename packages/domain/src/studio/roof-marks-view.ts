import { lengthHeld, type RoofEdgeTrust, type StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { roofCurvesOf } from './roof-curves';
import { lengthIsFirst, lengthsOfPlan, onPicture } from './roof-length';
import { type CurveView, cornersShownOf, curveViewOf, sidesWith } from './roof-round';
import { cornerAfter, edgeLengths, roofMiddle } from './roof-shape';

/** Each roof's marks as the roof step draws them: its edges and their labels. */

/** One edge as its label shows it. */
export interface EdgeView {
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  readonly metres: number;
  readonly trust: RoofEdgeTrust;
  /** No person set it — from the picture, or the market's usual size: its label reads "about". */
  readonly about: boolean;
  /** The longest length from the picture, before any is set: type it first. */
  readonly pulse: boolean;
  /** A side of a round side: its own length, +, and tap band give way to the curve's one. */
  readonly inCurve: boolean;
}

/** One roof as its marks show it. */
export interface RoofMarksView {
  readonly id: string;
  readonly corners: readonly GroundPoint[];
  readonly middle: GroundPoint;
  readonly edges: readonly EdgeView[];
  /** Each corner shows its dot, but one inside a round side, which is one thing. */
  readonly cornerShown: readonly boolean[];
  /** The round sides: one length each, and one handle at the middle of each that is not a circle. */
  readonly curves: readonly CurveView[];
}

export function roofMarksOf(document: StudioDocument): readonly RoofMarksView[] {
  return document.roofs.map((roof) => {
    const lengths = edgeLengths(roof.corners);
    const longest = lengths.indexOf(Math.max(...lengths));
    // Type it first: on a picture roof, the length that will size the picture; on a typed or grid
    // roof, its longest while none of its own is set. A plan's outline came with its lengths.
    const pulses = onPicture(roof)
      ? lengthIsFirst(document, roof.tracedOn) && !lengthsOfPlan(roof)
      : !roof.edges.some(lengthHeld);
    const curves = roofCurvesOf(roof);
    const sides = new Set(curves.flatMap((curve) => sidesWith(roof, curve.from)));
    return {
      id: roof.id,
      corners: roof.corners,
      middle: roofMiddle(roof.corners),
      cornerShown: cornersShownOf(roof),
      curves: curves.map((curve) => curveViewOf(roof, curve)),
      edges: lengths.map((metres, i) => ({
        inCurve: sides.has(i),
        from: roof.corners[i] as GroundPoint,
        to: cornerAfter(roof.corners, i),
        metres,
        trust: roof.edges[i] ?? 'traced',
        about: !lengthHeld(roof.edges[i] ?? 'traced'),
        pulse: pulses && i === longest,
      })),
    };
  });
}
