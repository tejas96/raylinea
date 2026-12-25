import type { SetEdgeTrust, StudioDocument } from './document';
import { faultOf, roofAt, withRoof } from './roof-check';
import { circleOf } from './roof-curves';
import {
  CIRCLE_MIN_M,
  firstLengthSet,
  LENGTH_MAX_M,
  type LengthResult,
  lengthSizesPicture,
} from './roof-length';
import { curveViewOf, roomFor } from './roof-round';
import { arcOfCurve, arcPieces, curveOnArc } from './roof-round-arc';

/**
 * A circle's width across set by a person. As with an edge, the first on a roof traced on a picture sizes the
 * picture and every roof on it; any other makes the circle wider or narrower about its middle. Its sides
 * are one length, so all of them are as told. `null` for a roof that is no circle.
 */
export function circleSet(
  document: StudioDocument,
  roofIndex: number,
  metres: number,
  trust: SetEdgeTrust,
): LengthResult | null {
  const roof = roofAt(document, roofIndex);
  const curve = circleOf(roof);
  const arc = curve === null ? null : arcOfCurve(roof, curve);
  if (curve === null || arc === null) return null;
  if (metres < CIRCLE_MIN_M) return { kind: 'refused', refusal: 'circle_small' };
  if (metres > LENGTH_MAX_M) return { kind: 'refused', refusal: 'too_long' };
  const grown = { ...arc, radius: metres / 2 };
  // As many pieces as its new size takes.
  const pieces = arcPieces(grown, 0, curve.sides + roomFor(document, roof));
  const edges = Array.from({ length: pieces }, () => trust);
  if (lengthSizesPicture(document, roofIndex)) {
    const ready = withRoof(document, roofIndex, curveOnArc(roof, curve, arc, pieces));
    const k = metres / curveViewOf(roof, curve).metres;
    const first = firstLengthSet(ready, roofIndex, edges, { edge: null, metres, k });
    return first.kind === 'done' ? { ...first, moves: null } : first;
  }
  const set = { ...curveOnArc(roof, curve, grown, pieces), edges };
  const fault = faultOf(set.corners);
  if (fault !== null) return { kind: 'refused', refusal: fault };
  return { kind: 'done', document: withRoof(document, roofIndex, set), moves: null };
}
