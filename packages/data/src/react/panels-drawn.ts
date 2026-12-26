import type { GroundPoint, ModelPoint } from '@raylinea/domain';

import type { PanelRowShown } from './panel-row-shown';
import type { SafetyDrawn } from './panels-safety-view';
import type { PanelsSunDrawn } from './panels-sun-view';
import type { RowInScene } from './row-hand-view';

/** What the scene draws of the Panels step (`panels-shown.ts` makes it). */

/** What the scene draws of the Panels step. */
export interface PanelsDrawn {
  readonly rows: readonly PanelRowShown[];
  /** Round each panel placed, in the steps before this one, which draw no panels. */
  readonly rings: readonly (readonly ModelPoint[])[];
  /** The row in hand, left out of `rows`, with what stands round it. */
  readonly hand: RowInScene | null;
  /** The roofs a layout is being worked out for: a soft light goes over them. */
  readonly placing: readonly ScenePlate[];
  /** The floor a person gets to, each roof's at its own height. */
  readonly walked: readonly WalkedGround[];
  /** The ground of the place pressed, lit while its reason is said; and round each thing nobody can reach. */
  readonly lit: readonly LitGround[];
  readonly safety: SafetyDrawn;
  /** Round each row a person changed that stays while a new layout is on offer, and the middle of all the
   * panels: the row's word stands on its side away from it. */
  readonly stays: {
    readonly rows: readonly (readonly ModelPoint[])[];
    readonly from: ModelPoint;
    /** Round each other row: a word covers none of them. */
    readonly others: readonly (readonly ModelPoint[])[];
  } | null;
  /** The sun's colours, on each panel or on the roofs; `null` while they do not show. */
  readonly sun: PanelsSunDrawn | null;
  /** Round each row in hand beside the first one. */
  readonly picked: readonly (readonly ModelPoint[])[];
  /** The area drawn for the panels that are added. */
  readonly area: readonly ModelPoint[] | null;
  /** Where people come up, as a person showed it. */
  readonly waysUp: readonly { readonly at: GroundPoint; readonly upM: number }[];
}

/** A flat piece of a roof's top, or one side of a sloped one. */
export interface ScenePlate {
  readonly corners: readonly ModelPoint[];
}

/** A piece of the floor people walk, and its triangles: each corner by its place in its rings, in order. */
export interface WalkedGround extends LitGround {
  readonly triangles: readonly number[];
}

/** A piece of a roof's top, its holes left out of it. */
export interface LitGround {
  readonly outer: readonly ModelPoint[];
  readonly holes: readonly (readonly ModelPoint[])[];
}
