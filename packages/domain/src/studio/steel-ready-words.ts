import type { KnownHold } from './panel-layout';
import type { PanelKind, PanelRow } from './panels';
import type { RoofFacts } from './roof-levels';
import type { RoofMaterial } from './roof-material';
import type { SteelCable, SteelFloor, SteelInRoof } from './steel';
import type { CardFrame } from './steel-ready';

/**
 * The words of a roof's offer before its steel: which frames, the one question each
 * waits on, the honest words on its tile, the reason one stands grey, and the roof's own word where it
 * takes none. Keys only: the screen's copy names them in each language.
 */

export { ROOF_FRAMES, type RoofFrame } from './steel-ready';
/** A frame a roof offers: any frame of the card. */
export type OfferedFrame = CardFrame;

/** The one question a frame waits on, in the order its feet need the answers. */
export type ReadyAsk =
  | 'like'
  | 'slab_mm'
  | 'tile_mm'
  | 'coba_mm'
  | 'beams'
  | 'tiles_hold'
  | 'rafters'
  | 'seams'
  | 'ribs'
  | 'purlins'
  | 'purlin_kind'
  | 'sheet_mm'
  | 'rib_wide'
  | 'clamp_range'
  | 'asbestos'
  | 'solid_board'
  | 'maker_letter'
  | 'takes_weights'
  | 'cable_anchor'
  | 'maker'
  | 'frame_mm';

/** The honest words on a frame's tile. */
export type ReadyWord =
  /** "Not on the purlins: MNRE asks it" — on an Indian subsidy job. */
  | 'not_on_purlins'
  /** "For the subsidy: no". */
  | 'subsidy_no'
  | 'engineer_draws'
  | 'engineer_beams'
  /** "Rail-less needs the panels turned". */
  | 'turn_panels'
  /** "No frame: these panels are the roof"; "Solar tiles: when the panel catalog has them". */
  | 'no_frame_roof'
  | 'solar_tiles_later'
  /** "Old cover taken off and the roof made good round the panels: by others". */
  | 'cover_by_others'
  | 'runs_hotter'
  | 'spare_tiles'
  | 'slate_roofer'
  | 'old_shake'
  | 'no_hook_fits'
  | 'sealed_by_roofer'
  | 'soil_weight'
  | 'gravel_cleared'
  | 'bolt_in_brick'
  | 'slab_has_bolts_off'
  | 'pull_unknown'
  | 'ask_rail_maker';

/** Why a frame stands grey on this roof. */
export type ReadyOff =
  | 'rib_wide'
  | 'sheet_thin'
  | 'brick'
  | 'too_flat'
  | 'too_steep'
  | 'kit_size'
  | 'no_weights'
  | 'slab_has';

export interface ReadyOffer {
  readonly ready: OfferedFrame;
  readonly hold: KnownHold;
  readonly ask: ReadyAsk | null;
  readonly says: readonly ReadyWord[];
  readonly off: ReadyOff | null;
}

/** How far people keep clear round a roof they would fall through (`people_fall`), as its word says. */
export const FALL_THROUGH_CLEAR_M = 0.5;

/** A roof's own word where it takes no frame at all. */
export type ReadyNone =
  | 'no_panels'
  | 'people_fall'
  | 'thatch_burns'
  | 'asbestos'
  | 'engineer_draws';

export interface ReadyRoof {
  readonly offers: readonly ReadyOffer[];
  readonly none: ReadyNone | null;
  /** "What is it like?": a roof of `other` waits on it before anything. */
  readonly ask: ReadyAsk | null;
  /**
   * Its rows whose hold the roof does not take — its material said after they were laid: each takes
   * the frame picked on its line (`rowFrameOf`).
   */
  readonly strays: readonly string[];
}

export interface ReadyRoofFacts {
  readonly roofFacts: RoofFacts;
  /** What a person said of the roof's floor. */
  readonly floor?: SteelFloor;
  readonly kinds: readonly PanelKind[];
  /** An Indian subsidy job: the words MNRE's rules bring. */
  readonly subsidy: boolean;
  /** The cable frame and the in-roof kit the company typed, where it typed one. */
  readonly makers: { readonly cable: SteelCable | null; readonly inRoof: SteelInRoof | null };
}

/** A roof as its offer reads it: its material (`other` read as what it is like), its rows, its slope. */
export interface Seen {
  readonly material: RoofMaterial;
  readonly floor: SteelFloor | undefined;
  readonly rows: readonly PanelRow[];
  readonly facts: ReadyRoofFacts;
  readonly slopeDeg: number;
}

type More = Partial<Pick<ReadyOffer, 'ask' | 'says' | 'off'>>;

export const offer = (ready: OfferedFrame, hold: KnownHold, more: More = {}): ReadyOffer => ({
  ready,
  hold,
  ask: more.ask ?? null,
  says: more.says ?? [],
  off: more.off ?? null,
});

/** The first of the facts a frame needs that a person has not given, in order. */
export const firstAsk = (asks: readonly (readonly [ReadyAsk, boolean])[]): ReadyAsk | null =>
  asks.find(([, missing]) => missing)?.[0] ?? null;

/** A row's panel, from the design's kinds. */
export const panelOf = (seen: Seen, row: PanelRow) =>
  seen.facts.kinds.find((kind) => kind.id === row.kind)?.spec;

/** Whether any row's panel lacks its clamp range. */
export const noClampRange = (seen: Seen): boolean =>
  seen.rows.some((row) => {
    const spec = panelOf(seen, row);
    return spec?.clampFromMm == null || spec.clampToMm == null;
  });
