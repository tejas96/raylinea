import type { RoofName, SteelFrameId, SteelPick } from '@raylinea/domain';
import type { SteelLengthView } from './steel-sizes-view';

/**
 * Rails on a sheet or tile roof as the Structure step shows them: a picked rail's
 * supports and their acts, and rail-less's panels turned by the Panels step's own layout.
 */

/**
 * A picked rail's supports: apart in the middle and near the roof's edges, from
 * its frame's rail table, with the edge strip the closer spacing stands in and where the strip and
 * the spacings come from. The maker lays the supports by them in the worker.
 */
export interface SteelRailsView {
  readonly frame: SteelFrameId;
  readonly roof: RoofName | null;
  /** The row's number as the list says it ("Row 6"). */
  readonly row: number;
  readonly middle: SteelLengthView;
  /** Near the edges: the middle's own while one spacing stands everywhere (`same`). */
  readonly edges: SteelLengthView;
  readonly same: boolean;
  /** They stand closer near the edges than in the middle. */
  readonly closer: boolean;
  /** The edge strip the closer spacing stands in, by the code that names it; `null` with none. */
  readonly strip: { readonly source: string } | null;
  /** Where the spacings come from; `null`: the app's own start. */
  readonly source: string | null;
}

/** A picked rail's supports: opened from its pill, each change one Undo step. */
export interface SteelRailMoves {
  readonly openRails: (pick: SteelPick) => void;
  /** Apart in the middle; `null`: back to the frame's start. */
  readonly railMiddle: (metres: number | null) => void;
  readonly railEdges: (metres: number) => void;
  /** *Same spacing everywhere*: near the edges as in the middle. */
  readonly railSame: () => void;
}

/**
 * The turned layout as the card says it, the way the Panels step reads a layout (`LayoutRead`): its
 * panels and their kWp, still worked out, or not worked out (*Try again*: `SteelMoves.turnAgain`).
 */
export type SteelTurnedView =
  | { readonly panels: number; readonly kwp: number | null }
  | 'coming'
  | 'failed';
