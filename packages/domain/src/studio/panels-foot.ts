import type { GroundPoint } from './ground';
import type { AddPanels } from './panels-add';
import type { PanelPickerState } from './panels-picker';
import type { SafetyItem, SafetyKind } from './panels-safety';

/** What stands open in the Panels step: one part at its foot or beside its tool. */

/** The place whose sun is said: a panel of a row, or a place of a roof. */
export type SunSpot =
  | { readonly row: string; readonly cell: number }
  | { readonly on: string; readonly at: GroundPoint };

/** *Sun on each panel* (S34). */
export interface PanelsSunState {
  readonly show: 'panels' | 'roof';
  /** Panels with less of their sun than this go, in whole percent. */
  readonly below: number;
  /** The place tapped. */
  readonly spot: SunSpot | null;
}

/** What stands at the foot of the step; with nothing open, its pill does. */
export type PanelsFoot =
  | { readonly kind: 'card' }
  /** Every row of the design in one list; a row may be in hand beside it. */
  | { readonly kind: 'rows' }
  /** Several rows are picked: a press on the model draws a box over them. */
  | { readonly kind: 'many' }
  /** Panels added by hand. */
  | ({ readonly kind: 'add' } & AddPanels)
  /**
   * `from`: what opened it, which comes back once it closes. `row`: it picks another panel for the
   * rows in hand, this one first; `null`, for what the step lays next.
   */
  | {
      readonly kind: 'picker';
      readonly picker: PanelPickerState;
      readonly from: 'card' | 'pill' | 'many';
      readonly row: string | null;
    }
  /** The roof waits for a tap where people come up; `from` as above. */
  | { readonly kind: 'way_up'; readonly from: 'card' | 'pill' }
  /** The question over the panels that no longer fit. `back`: as `draw`, whose rod they made way for. */
  | { readonly kind: 'cut'; readonly back: 'structure' | null }
  /** Why this place of a roof is empty. */
  | { readonly kind: 'why'; readonly on: string; readonly at: GroundPoint; readonly reachM: number }
  /** The way a person walks to every panel. */
  | { readonly kind: 'way' }
  /** The sun on each panel, or on the whole roof, and the panels under a limit taken out. */
  | ({ readonly kind: 'sun' } & PanelsSunState)
  /** Safety and free space, its walkway's width on the slider. */
  | { readonly kind: 'safety' }
  /**
   * The roof waits for a rail, a lifeline, a rod or an area to be put on it. `onWall`: the edge tapped for a
   * rail has a wall. `back`: the Structure step asked for a rod, and its closing leads there again.
   */
  | {
      readonly kind: 'draw';
      readonly what: SafetyKind;
      readonly onWall: boolean;
      readonly back: 'structure' | null;
    }
  /** One of them, picked: its height, and Delete. */
  | { readonly kind: 'item'; readonly item: SafetyItem };

/** One of Safety's things asked for: the roof waits for it (`PanelsFoot`'s `draw`). */
export type SafetyAsked =
  | { readonly what: SafetyKind; readonly onWall?: boolean }
  | { readonly what: 'rod'; readonly back: 'structure' };

/** The card stands at the foot, or waits under the part on top of it. */
export const cardStands = (foot: PanelsFoot | null): boolean =>
  foot?.kind === 'card' || (foot !== null && 'from' in foot && foot.from === 'card');

/** What opened the part that opens now: the card where it stands, the picked rows, else the pill. */
export const footFrom = (foot: PanelsFoot | null): 'card' | 'pill' | 'many' =>
  cardStands(foot) ? 'card' : foot?.kind === 'many' ? 'many' : 'pill';

/**
 * What stands at the foot once the part on top of it closes: the card under it, Safety under what was
 * drawn from it (never under what the Structure step asked for), the rod that step asked for under the
 * question its place raised, else nothing.
 */
export const footUnder = (foot: PanelsFoot | null): PanelsFoot | null => {
  if (foot?.kind === 'draw') return foot.back === null ? { kind: 'safety' } : null;
  if (foot?.kind === 'cut' && foot.back !== null)
    return { kind: 'draw', what: 'rod', onWall: false, back: foot.back };
  if (foot === null || !('from' in foot)) return null;
  return foot.from === 'pill' ? null : { kind: foot.from };
};

/** The step that asked for what stands at the foot, where its closing leads; `null`: this one did. */
export const footAsker = (foot: PanelsFoot | null): 'structure' | null =>
  foot?.kind === 'draw' || foot?.kind === 'cut' ? foot.back : null;

/** One line about the roof stands at the foot: the roof still answers a tap beside it. */
export const footGivesWay = (foot: PanelsFoot | null): boolean =>
  foot?.kind === 'why' || foot?.kind === 'way' || foot?.kind === 'item';

/** It opens beside its own tool, as the Objects step's lists do; on a phone it holds the foot. */
export const footBeside = (foot: PanelsFoot | null): boolean =>
  foot?.kind === 'rows' || foot?.kind === 'add';

/** It holds the foot alone: the tools and the pill wait. */
export const footAlone = (foot: PanelsFoot | null): boolean =>
  foot !== null && foot.kind !== 'many' && !footBeside(foot);

/** A row may be in hand beside what stands open. */
export const footLetsRows = (foot: PanelsFoot | null): boolean =>
  foot === null || foot.kind === 'rows' || foot.kind === 'many' || footGivesWay(foot);
