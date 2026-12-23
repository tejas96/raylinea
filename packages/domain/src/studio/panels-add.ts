import type { GroundPoint } from './ground';
import type { PanelRow } from './panels';

/** Panels added by hand: one, a block of them, or as many as a drawn area holds. */

export const PANEL_ADDS = ['one', 'block', 'area'] as const;
export type PanelAdd = (typeof PANEL_ADDS)[number];

/** The squares a block is slid over: so many panels along the row, and so many up it. */
export const BLOCK_SQUARES = { across: 8, up: 3 } as const;

export interface AddPanels {
  readonly what: PanelAdd;
  readonly way: PanelRow['way'];
  readonly across: number;
  readonly up: number;
  /** The area drawn, with the panels it would hold in glass. */
  readonly area: { readonly on: string; readonly corners: readonly GroundPoint[] } | null;
  /** The last tap found no free place for what was asked. */
  readonly missed: boolean;
}

export const ADD_START: AddPanels = {
  what: 'one',
  way: 'upright',
  across: 5,
  up: 2,
  area: null,
  missed: false,
};

/** Another choice takes the drawn area's glass with it only where that area is no longer asked for. */
export function addChosen(add: AddPanels, to: Partial<AddPanels>): AddPanels {
  const next = { ...add, missed: false, ...to };
  return next.what === 'area' ? next : { ...next, area: null };
}
