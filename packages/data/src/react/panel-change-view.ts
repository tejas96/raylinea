import type { GroundPoint, RoofName } from '@raylinea/domain';
import type { PanelOffered } from './panel-kind-of';

/** The card that changes rows that stand, as the screen draws it. */

/** The panels of the card's roofs on one side of a change: which, how many, and what size. */
export interface ChangeSide {
  readonly panel: PanelOffered | null;
  readonly count: number;
  /** As it is shown. */
  readonly kwp: number;
  /** Every panel of the design then, from above. */
  readonly panels: readonly (readonly GroundPoint[])[];
}

export interface CardChange {
  readonly what: 'layout' | 'panel';
  /** How many panels stand on the card's roofs now. */
  readonly from: number;
  /** It is for every roof, or for one of them, by id; `null` where the design has one alone. */
  readonly roofs: {
    readonly on: string | null;
    readonly options: readonly { readonly roof: string; readonly name: RoofName }[];
  } | null;
  /** The rows a person changed here: how many panels they hold, and whether they stay. */
  readonly keeps: { readonly on: boolean; readonly count: number } | null;
  /**
   * Another layout with nothing to change: every row stays as it is and none is new, for a person `locked`
   * them all or keeps those they changed (`kept`). `null` where something changes.
   */
  readonly rests: 'locked' | 'kept' | null;
  /** Another panel, and not as many of them fit as stand there now: how many do; else `null`. */
  readonly fitsOnly: number | null;
  /** Another panel: what stands now, and what would. */
  readonly now: ChangeSide;
  readonly next: ChangeSide | null;
  /** The design would hold two models of panel. */
  readonly mixed: boolean;
}
