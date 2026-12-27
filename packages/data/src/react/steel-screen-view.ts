import type {
  CardFrame,
  RoofLineKey,
  SteelCardNote,
  SteelFrameNamed,
  SteelHoldsShown,
  SteelNoteAnswer,
  SteelOwnSheet,
  SteelUnweighed,
  StructureFoot,
} from '@raylinea/domain';
import type { EngineerScreen, SteelFollowScreen } from './steel-follow-view';
import type { FramesScreen } from './steel-frames-view';
import type { SteelLegsScreen } from './steel-legs-view';
import type {
  SteelCardView,
  SteelRoofsScreen,
  SteelShown,
  SteelStormSaid,
} from './steel-roofs-view';
import type { SteelRowsScreen } from './steel-rows-view';
import type { SteelNumberView, SteelSizesMoves, SteelSizesView } from './steel-sizes-view';
import type { SteelViewsScreen } from './steel-views-view';
import type { WalksScreen } from './steel-walks-view';
import type { WeatherScreen } from './weather-view';

// The card's own shapes live in `steel-card-view.ts`; the roofs' screens re-export them.
export type { SteelCardView, SteelShown, SteelStorm, SteelTile } from './steel-roofs-view';

/**
 * What the Structure step shows: its first card, its bar at rest, More, its notes, and
 * the one line it says while it has no steel. Numbers come from the steel maker in the worker; one the
 * maker has not answered yet is `null`, and its place waits.
 */

/** The steel at rest, in one line: named as `SteelFrameNamed` says; `others` counts its other kinds. */
export interface SteelBarView extends SteelFrameNamed, SteelHoldsShown {
  readonly size: SteelShown | null;
  readonly others: number;
  readonly kg: number | null;
  /** Whole bars to buy, and their length. */
  readonly bars: number | null;
  readonly barM: number;
  /** Worked out again after a change: the last numbers stand, quiet, until the new ones are in. */
  readonly coming: boolean;
  /** Notes that wait under More. */
  readonly notes: number;
  /** What its kilos leave out, as nobody gave it: they say so. */
  readonly unweighed: SteelUnweighed | null;
}

/** The notes as their sheet shows them: while their steel is made again, its last notes, `coming`. */
export interface SteelNotesShown {
  readonly notes: readonly SteelCardNote[];
  /** Their steel is worked out again: the notes stand, the quiet ring beside them. */
  readonly coming: boolean;
  /** Blocks stand plain because a storm fact is not in: said as the card says it. */
  readonly storm: SteelStormSaid | null;
}

/** What the step says while it has no steel to show. */
export type SteelSaid =
  /** No panels yet. */
  | { readonly kind: 'no_panels' }
  /** The maker takes longer than a moment. */
  | { readonly kind: 'making' }
  /**
   * The maker failed; the panels stay. `card`: every steel of the card failed, so no frame is left to
   * pick — over steel the design has (`chosen`) or as its first. `chosen`: the design has steel, which
   * stays saved: × on the card goes back to it, and the design's own steel failing offers *Try again*,
   * *Change the steel* (whose card marks that steel as not made and keeps every other frame) or *No
   * steel*. With none chosen, *Go on without* puts the card aside.
   */
  | { readonly kind: 'failed'; readonly chosen: boolean; readonly card: boolean }
  /** × on the first card: no steel, nothing saved. */
  | { readonly kind: 'none'; readonly panels: number };

/** Rows whose steel changed by itself while the step was away (`useSteelFlash`): they flash once. */
export interface SteelFlash {
  /** The tables that flash, by their place in the maker's answer. */
  readonly tables: ReadonlySet<number>;
  /** New for each flash, so the page starts it again. */
  readonly id: number;
}

/** The places on the bar, in their order: Sizes turns the marks on; each other opens its view. */
export const STEEL_PLACES = ['sizes', 'parts', 'plan', 'weather'] as const;
export type SteelPlace = (typeof STEEL_PLACES)[number];

/** The places this steel has: with every table in and no leg among them, there is no leg to plan. */
export const steelPlacesOf = (legs: number | null): readonly SteelPlace[] =>
  legs === 0 ? STEEL_PLACES.filter((place) => place !== 'plan') : STEEL_PLACES;

/**
 * What holds the step's foot over the bar, one part at a time; the page draws it by its kind. A part
 * with a view of its own carries it. `away` (what changed while the step was away) and `walk_line` (a
 * rail the rule asks) hold the foot on a phone only: on a laptop they stand at the top, and the bar
 * keeps the foot. So does `more`: on a laptop it opens over its own button, the bar staying (`M21`).
 * A picked part is no holder: its pill stands in the bar's own place.
 */
export type SteelFootHeld =
  | { readonly kind: 'card'; readonly card: SteelCardView }
  | { readonly kind: 'more' }
  /**
   * Every note, each with its own key (`keys`) and where a person answers it (`sets`, which names its
   * button; `null`: it only says something, and has none).
   */
  | {
      readonly kind: 'notes';
      readonly notes: readonly SteelCardNote[];
      readonly keys: readonly string[];
      readonly sets: readonly (SteelNoteAnswer | null)[];
      /** Their steel is worked out again, and the storm fact not in (`SteelNotesShown`). */
      readonly coming: boolean;
      readonly storm: SteelStormSaid | null;
    }
  /** Parts, the leg plan, how it is built, the walk: `views` says which. */
  | { readonly kind: 'view' }
  | { readonly kind: 'weather'; readonly weather: WeatherScreen }
  | { readonly kind: 'number'; readonly number: SteelNumberView }
  | { readonly kind: 'frames'; readonly frames: FramesScreen }
  | { readonly kind: 'engineer'; readonly engineer: EngineerScreen }
  /** A leg's shape or height, legs being placed, a leg taken out: `legs` holds the sheet. */
  | { readonly kind: 'legs' }
  /** A row's, a joint's, a foot's sheet, All steel, the fall, a rod, a slab joint: `hand` holds it. */
  | { readonly kind: 'hand' }
  /**
   * A question of the card, the floor, a maker, a pergola, the ribs, legs that met a thing, taps on
   * the 3D: `roofs`.
   */
  | { readonly kind: 'roofs' }
  | { readonly kind: 'walks' }
  /** The maker failed (`said`). */
  | { readonly kind: 'failed' }
  | { readonly kind: 'away' }
  | { readonly kind: 'walk_line' };

/** What holds the foot on a phone only: a laptop keeps its bar under it. */
const PHONE_HOLDS: ReadonlySet<SteelFootHeld['kind']> = new Set(['away', 'walk_line', 'more']);

/** Whether what holds the foot holds it on a laptop too, where the bar then gives way. */
export const footHolds = (held: SteelFootHeld | null): boolean =>
  held !== null && !PHONE_HOLDS.has(held.kind);

export interface SteelMoves {
  /** The card: *Choose steel*, or the steel's name on the bar. */
  readonly openCard: () => void;
  /** A frame picked on a line of the card, by the line's key. */
  readonly pick: (line: RoofLineKey, ready: CardFrame) => void;
  /** A company frame's tile picked on a line of the card: the frame's row id (`A1`, `E20`). */
  readonly pickOwn: (line: RoofLineKey, own: string) => void;
  /** *Use this steel*: one Undo step. */
  readonly use: () => void;
  /** × on the card: with no steel, the design goes on without it, and nothing is saved. */
  readonly closeCard: () => void;
  readonly openMore: () => void;
  readonly openNotes: () => void;
  /** Done or × on what stands on top: what opened it comes back. */
  readonly close: () => void;
  readonly retry: () => void;
  readonly goWithout: () => void;
  /** *Back to Panels* where there are none yet. */
  readonly toPanels: () => void;
  /** One of the bar's places, once its screen is there. */
  readonly openPlace: (place: SteelPlace) => void;
  /** Out of the step: what is open closes. */
  readonly leave: () => void;
  /** The way back (Esc, the phone's back): closes what is open; `false` with nothing open. */
  readonly back: () => boolean;
  /** *Turn them in Panels*: the turning line's rows laid again the other way, one Undo (`R19`). */
  readonly turnRows: () => void;
  /** The turned layout asked again, after it could not be worked out. */
  readonly turnAgain: () => void;
  /** The weather asked again, where the storm facts could not be read (`SteelCardView.storm`). */
  readonly weatherAgain: () => void;
  /**
   * The card that changes the steel: the legs apart at most of the roof it acts on, or back to its
   * frames' own (`null`); that roof's steels are made again with it, every other roof's stay. Nothing
   * is saved until the yes.
   */
  readonly cardSpan: (metres: number | null) => void;
  /**
   * The card that changes the steel, on the roof it acts on: its steel as it is, its pick let go — *As
   * now* with `null`, *Fewer legs* with the legs apart at most it stands at.
   */
  readonly cardNow: (metres: number | null) => void;
}

/** More's own sheets: the company's frames, and the engineer's list. */
export interface SteelOwnMoves {
  readonly openOwn: (part: SteelOwnSheet) => void;
}

export interface SteelScreen {
  /** The Structure step is in hand. */
  readonly here: boolean;
  /** What holds the foot now, over the bar; `null`: the bar does (`footHolds`). */
  readonly held: SteelFootHeld | null;
  /** A part of the step holds the foot on a laptop too: `footHolds(held)`. */
  readonly footOpen: boolean;
  readonly foot: StructureFoot | null;
  /** The card; `null` while it is not shown. */
  readonly card: SteelCardView | null;
  /** The bar at rest; `null` with no steel, or while something holds the foot (`footOpen`). */
  readonly bar: SteelBarView | null;
  /** More, with the notes of the design's own steel; `null` while it is closed. */
  readonly more: { readonly notes: number; readonly coming: boolean } | null;
  /** The notes, opened from the card, from More or from the Result step's note; `null` while closed. */
  readonly notes: SteelNotesShown | null;
  /** The one line said while there is no steel to show; `null` with none. */
  readonly said: SteelSaid | null;
  /** What waits for a person's look: the amber dot in the step list. */
  readonly toCheck: number;
  /** Those of them that the list of notes names. */
  readonly notesToLook: number;
  /** The reader may change the design: a reader who may not sees the steel alone. */
  readonly editable: boolean;
  /** The bar's places, in their order. */
  readonly places: readonly SteelPlace[];
  /** The step's acts, with those of the sizes, a picked part and More's own sheets. */
  readonly moves: SteelMoves & SteelSizesMoves & SteelOwnMoves;
  /** The weather of the place, while it stands at the foot. */
  readonly weather: WeatherScreen | null;
  /** *Sizes* on the bar is on. */
  readonly sizesOn: boolean;
  /** The sizes on the steel, and the picked part; `null` with Sizes off and nothing picked. */
  readonly sizes: SteelSizesView | null;
  /** A row's number open at the foot; `null` while none is. */
  readonly number: SteelNumberView | null;
  /** Parts, the leg plan, how it is built and the walk: the one open, and their acts. */
  readonly views: SteelViewsScreen;
  /** The card's questions, the floor, the legs that met a thing, and the four more frames' sheets. */
  readonly roofs: SteelRoofsScreen;
  /** The walkways: the paths offered, each one's choices, the line at the top. */
  readonly walks: WalksScreen;
  /** A picked leg: its acts, its pull, its sheets, and legs being placed. */
  readonly legs: SteelLegsScreen;
  /** A row's, a joint's and a foot's sheets, All steel, the floor's fall, a slab joint, a part's acts. */
  readonly hand: SteelRowsScreen;
  /** What changed while the step was away: its one note, and the rows it names. */
  readonly follow: SteelFollowScreen;
  /** The company's own frames, while their sheet is open. */
  readonly frames: FramesScreen | null;
  /** The engineer's list, while it is open, or while a person who may sign is in the Result step. */
  readonly engineer: EngineerScreen | null;
  /** Rows whose steel changed by itself while the step was away: their numbers flash once. */
  readonly flash: SteelFlash | null;
}
