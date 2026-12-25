import type { Roof, StudioDocument } from './document';
import { GROUND_REACH_M, type GroundPoint } from './ground';
import { between, CORNER_GAP_M, edgesCross } from './roof-shape';
import type { Guide, RoofSnap } from './roof-snap';

/**
 * What every change to a standing roof answers: the design after it, or why
 * it is not made. Every change works on the whole document, so one change is one Undo, and is
 * checked the same way: no edges that cross, nothing past the site's reach. No roof is refused for
 * lying over another.
 */

/** Why a change is not made. */
export type EditRefusal =
  /** What was typed is no number: letters, a minus, a second point. */
  | 'not_a_number'
  | 'too_short'
  | 'too_long'
  | 'would_cross'
  | 'too_far'
  /** Two corners would stand within `CORNER_GAP_M` of each other. */
  | 'too_close'
  /** A typed or measured length would change because of another edge; `edge` names it. */
  | 'held_length'
  /** Both lengths at a dragged corner are typed: the corner cannot move. */
  | 'two_held'
  | 'keeps_three'
  | 'too_many_corners'
  /** The first length would stretch the picture past five times, or shrink it past a fifth. */
  | 'scale_out_of_range';

export type EditResult =
  | { readonly kind: 'done'; readonly document: StudioDocument }
  | { readonly kind: 'refused'; readonly refusal: EditRefusal; readonly edge?: number };

/** A drag in hand: the roof as it would stand, what it snapped to, and why it would go back. */
export interface DragResult {
  readonly document: StudioDocument;
  readonly snap: RoofSnap | null;
  readonly fault: EditRefusal | null;
  /** The lines the dragged corner is held on, drawn dashed across the map. */
  readonly guides: readonly Guide[];
  /** Where two lines cross near the dragged corner, not taken: let go on it to take it. */
  readonly ghost?: GroundPoint;
}

export interface TurnResult extends DragResult {
  /** The turn made, in degrees anticlockwise: what was asked, or the angle that lined it up. */
  readonly degrees: number;
  readonly snapped: boolean;
}

export function withRoof(document: StudioDocument, index: number, roof: Roof): StudioDocument {
  return { ...document, roofs: document.roofs.map((r, i) => (i === index ? roof : r)) };
}

export function roofAt(document: StudioDocument, index: number): Roof {
  const roof = document.roofs[index];
  if (roof === undefined) throw new RangeError(`no roof ${index}`);
  return roof;
}

/** A point past the site's reach about the pin, where no stored point may lie. */
export const pastReach = (c: GroundPoint): boolean =>
  Math.abs(c.east) > GROUND_REACH_M || Math.abs(c.north) > GROUND_REACH_M;

/** What is wrong with a roof standing on these corners: its own shape, and the site's reach. */
export function faultOf(corners: readonly GroundPoint[]): EditRefusal | null {
  if (corners.some(pastReach)) return 'too_far';
  if (edgesCross(corners)) return 'would_cross';
  if (corners.some((c, i) => corners.some((d, j) => j > i && between(c, d) < CORNER_GAP_M))) {
    return 'too_close';
  }
  return null;
}
