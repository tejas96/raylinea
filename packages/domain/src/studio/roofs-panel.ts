import type { StudioDocument } from './document';
import { roofMaterialNow } from './roof-levels';
import {
  type MaterialMarketFacts,
  materialFragile,
  materialsIn,
  materialsOrdered,
  ROOF_FIXED_LIKE,
  ROOF_MATERIAL_GROUPS,
  ROOF_MATERIALS_FIRST,
  type RoofFixedLike,
  type RoofMaterial,
  type RoofMaterialGroup,
} from './roof-material';
import type { MaterialPick } from './roof-material-set';
import { type RoofName, roofNameOf } from './roof-names';
import { MATERIAL_NAME_MAX } from './roof-parts';

/**
 * Roofs and the material picker: one of them open at a time. Roofs has its
 * own button beside the pencil, which only draws. The picker opens from a roof's sheet, never from
 * a row of Roofs: a row's whole face opens the roof's sheet, so a tap on its name never lands on a
 * type.
 */

/** What a tap on the pencil does now: it draws, or — while a roof is drawn — it stops. */
export type PencilDoes = 'draw' | 'stop';

/** How the picker shows its types: the market's first five, every type in groups, or a type of one's own. */
export type PickerMode = 'first' | 'all' | 'other';

/** A type of a person's own, as typed so far. */
export interface OtherDraft {
  readonly name: string;
  readonly fixedLike: RoofFixedLike;
}

export type RoofsPanel =
  | { readonly open: 'none' }
  /** `lit`: the row lit as Roofs opens — the row gone back to from its sheet. */
  | { readonly open: 'roofs'; readonly lit: number | null }
  | {
      readonly open: 'picker';
      readonly roof: number;
      readonly mode: PickerMode;
      readonly other: OtherDraft;
    };

export const ROOFS_PANEL_START: RoofsPanel = { open: 'none' };

export type RoofsPanelEvent =
  /** The Roofs button, or R: Roofs opens, or — while it or its picker is open — everything closes. */
  | { readonly kind: 'roofs' }
  /** ×, Esc, a tap outside, the phone's back: what is open closes, back to the sheet under it. */
  | { readonly kind: 'close' }
  /** Everything closes: an act that must show on the model, or a roof's sheet taking the place. */
  | { readonly kind: 'close_all' }
  /**
   * A roof deleted from the list: the list stays open while roofs are `left`, so they can be
   * deleted one after another; with none left it closes.
   */
  | { readonly kind: 'deleted'; readonly left: number }
  /** What the roof is made of, tapped in its sheet: the picker opens over it. */
  | { readonly kind: 'material'; readonly roof: number }
  | { readonly kind: 'mode'; readonly mode: PickerMode }
  | { readonly kind: 'other'; readonly draft: Partial<OtherDraft> }
  /** A type picked or confirmed: the picker closes, back to the sheet. */
  | { readonly kind: 'picked' };

const OTHER_START: OtherDraft = { name: '', fixedLike: 'concrete' };

export function roofsPanelAfter(state: RoofsPanel, event: RoofsPanelEvent): RoofsPanel {
  switch (event.kind) {
    case 'roofs':
      return state.open === 'roofs' || state.open === 'picker'
        ? ROOFS_PANEL_START
        : { open: 'roofs', lit: null };
    case 'close':
    case 'close_all':
      return ROOFS_PANEL_START;
    case 'deleted':
      return state.open === 'roofs' && event.left > 0
        ? { open: 'roofs', lit: null }
        : ROOFS_PANEL_START;
    case 'material':
      return {
        open: 'picker',
        roof: event.roof,
        mode: 'first',
        other: OTHER_START,
      };
    case 'mode':
      return state.open === 'picker' ? { ...state, mode: event.mode } : state;
    case 'other':
      return state.open === 'picker'
        ? { ...state, other: { ...state.other, ...event.draft } }
        : state;
    case 'picked':
      return state.open === 'picker' ? ROOFS_PANEL_START : state;
  }
}

/** A type's tile: its picture's facts. */
export interface MaterialTile {
  readonly type: RoofMaterial;
  readonly fragile: boolean;
  /** The roof is made of it now. */
  readonly on: boolean;
}

/** The picker as a screen draws it. */
export interface MaterialPickerView {
  readonly roof: number;
  readonly name: RoofName;
  readonly mode: PickerMode;
  /** What the roof is made of now, which Confirm keeps; and whether it still waits. */
  readonly now: RoofMaterial;
  readonly confirmed: boolean;
  /** The market's first five. */
  readonly first: readonly MaterialTile[];
  /** Every type in its group, in the groups' order; a type of one's own is apart, last. */
  readonly groups: readonly {
    readonly group: RoofMaterialGroup;
    readonly tiles: readonly MaterialTile[];
  }[];
  readonly other: OtherDraft & {
    readonly families: readonly RoofFixedLike[];
    /** The name's longest, and what Use would pick: `null` until it has a name. */
    readonly nameMax: number;
    readonly pick: MaterialPick | null;
  };
}

/** The picker for the panel as it stands; `null` when it is not open, or its roof is gone. */
export function materialPickerOf(
  document: StudioDocument,
  panel: RoofsPanel,
  market: MaterialMarketFacts,
): MaterialPickerView | null {
  const roof = panel.open === 'picker' ? document.roofs[panel.roof] : undefined;
  if (panel.open !== 'picker' || roof === undefined) return null;
  const now = roofMaterialNow(roof);
  const tile = (type: RoofMaterial): MaterialTile => ({
    type,
    fragile: materialFragile(type),
    on: type === now,
  });
  const name = panel.other.name.trim();
  return {
    roof: panel.roof,
    name: roofNameOf(document, panel.roof) ?? { kind: 'roof', number: panel.roof + 1 },
    mode: panel.mode,
    now,
    confirmed: roof.material?.confirmed === true,
    first: materialsOrdered(market).slice(0, ROOF_MATERIALS_FIRST).map(tile),
    groups: ROOF_MATERIAL_GROUPS.filter((group) => group !== 'other').map((group) => ({
      group,
      tiles: materialsIn(group).map(tile),
    })),
    other: {
      ...panel.other,
      families: ROOF_FIXED_LIKE,
      nameMax: MATERIAL_NAME_MAX,
      pick: name === '' ? null : { type: 'other', name, fixedLike: panel.other.fixedLike },
    },
  };
}
