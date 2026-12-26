import type {
  CardFrame,
  FloorAsk,
  FloorSaid,
  GroundBox,
  ModelPoint,
  ObjectKind,
  PergolaRain,
  ReadyAsk,
  RoofLineKey,
  RoofMaterial,
  RoofName,
  SightAt,
  SteelAskStarts,
  SteelCardNote,
  SteelClashSaid,
  SteelFloor,
  SteelFrameSheet,
  SteelMakerFrame,
  SteelUnusual,
} from '@raylinea/domain';
import type { SteelTapView } from './steel-taps-view';
import type { MakerTyped } from './use-steel-makers';

/**
 * What the Structure step's card shows for every roof, and the sheets its questions open:
 * each kind of roof a line with its own frames, the question that comes first, the floor, the legs that
 * met a thing, and the four more frames' own sheets. The card's own shapes live in
 * `steel-card-view.ts`; the roofs' screens re-export them.
 */

export type {
  SteelCardAsk,
  SteelCardLine,
  SteelCardView,
  SteelKitView,
  SteelLineRoofs,
  SteelStorm,
  SteelStormMissing,
  SteelStormSaid,
  SteelTile,
  SteelYes,
  SteelYesState,
} from './steel-card-view';
export type { SteelChangeView, SteelChangeYes, SteelFewerView } from './steel-change-view';
export type { SteelTileFigures } from './steel-figures-view';
export type { SteelShown } from './steel-sizes-view';

/** A question's sheet. */
export interface SteelAskView {
  readonly ask: ReadyAsk;
  readonly line: RoofLineKey;
  readonly material: RoofMaterial;
  /** The roofs the answer is said of; none in a design of one roof, or where the question is the panel's. */
  readonly roofs: readonly RoofName[];
  /** What was said of the roof's floor so far. */
  readonly floor: SteelFloor | null;
  readonly starts: SteelAskStarts;
  /**
   * The panel's clamp range from its manual, where its facts carry it, and how far the middle of its
   * long side is from its corner: a range past it is said.
   */
  readonly clamp: {
    readonly fromMm: number | null;
    readonly toMm: number | null;
    readonly middleMm: number | null;
  };
  /** The panel's frame height from its datasheet, mm; `null`: not said. */
  readonly frameMm: number | null;
  /**
   * How long the end clamps' bolts are at a frame height, mm, each length once: the steel shown now,
   * by the maker's own rule; `null` where no end clamp holds these rows.
   */
  readonly clampBolts: ((frameMm: number) => readonly number[]) | null;
  /** The values said that lie outside what is usual: each stands, with a line to check it on site. */
  readonly unusual: SteelUnusual;
  /** No steel stands on this roof until it is answered. */
  readonly blocks: boolean;
  /**
   * The numbers the sheet shows that the roof has no answer for yet, at the value each stands on: *Done*
   * says them, so a value already right takes one tap (`R15`, `R19`); `null` where none waits.
   */
  readonly shown: FloorSaid | null;
}

/** The floor's sheet: one roof at a time. */
export interface SteelFloorView {
  readonly roofs: readonly {
    readonly id: string;
    readonly roof: RoofName | null;
    readonly material: RoofMaterial;
  }[];
  readonly roof: string;
  readonly material: RoofMaterial;
  /** What the floor asks of this roof, by what it is made of: a slab's facts, a sheet's, rafters. */
  readonly asks: readonly FloorAsk[];
  readonly floor: SteelFloor | null;
  readonly unusual: SteelUnusual;
  /** A fall a person sets starts at 1 in this. */
  readonly fallStart: number;
  readonly starts: SteelAskStarts;
}

/** A thing legs stand on: its kind, and the thing of the Objects step by its own kind where it is one. */
export interface FeetThingNamed {
  readonly thing: SteelClashSaid;
  readonly named: ObjectKind | null;
}

/** Lines moved off a thing: how many, the first one's thing and how far. */
export interface SteelThingsMoved {
  readonly lines: number;
  readonly thing: SteelClashSaid;
  readonly byM: number;
}

/**
 * The legs that met a thing on the floor, of the design's own steel: lines moved off one, legs with no
 * free place, or both — never neither.
 */
export type SteelThingsView =
  | { readonly moved: SteelThingsMoved; readonly stuck: SteelThingsStuck | null }
  | { readonly moved: null; readonly stuck: SteelThingsStuck };

/** Legs with no free place: how many, and the first — what it stands on, and where. */
export interface SteelThingsStuck {
  readonly legs: number;
  /** The rows those legs hold, each once, by the numbers All steel shows. */
  readonly numbers: readonly number[];
  /** The first of them, by its panel row's id: *Move this row* picks it in Panels. */
  readonly row: string | null;
  /** The kinds of thing the legs stand on, each once with how many there are, in the order the rows meet them. */
  readonly on: readonly (FeetThingNamed & { readonly count: number })[];
  readonly beam: boolean;
  /** The first three things the legs stand on, each once, and where its name stands on the 3D. */
  readonly names: readonly (FeetThingNamed & { readonly at: ModelPoint })[];
  /** The first thing: the ground the camera frames round it and the floor it stands on; `null`: not found. */
  readonly look: {
    readonly box: GroundBox;
    readonly upM: number;
  } | null;
}

/** A pergola's sheet. */
export interface SteelPergolaView {
  readonly spanM: number;
  readonly rain: PergolaRain;
  /** The free height under its lowest steel; `null` while it is worked out. */
  readonly headM: number | null;
  /** The free height asked: 2.10 m, or the subsidy's 2.44 m. */
  readonly askedM: number;
  /** *Raise it*, by this much; `null` with nothing to raise. */
  readonly raiseM: number | null;
}

/** Rail-less points with no rib. */
export interface SteelRibsView {
  readonly rangeMm: number | null;
  readonly points: number;
  /** Points still with no rib after *Fit to the ribs*. */
  readonly after: number;
  /** *Fit to the ribs* would land more points than stand now; `false` while a fit just pressed is made. */
  readonly fits: boolean;
  /** A rib or a lap is tapped on every roof these points stand on: the rest repeat from it. */
  readonly ribTapped: boolean;
}

export interface SteelRoofMoves {
  readonly pickOn: (line: RoofLineKey, ready: CardFrame) => void;
  readonly openLine: (line: RoofLineKey | null) => void;
  readonly openAsk: (line: RoofLineKey, ask: ReadyAsk) => void;
  /** An answer of the open question, said of every roof of its line: one Undo step. */
  readonly answer: (said: FloorSaid) => void;
  /** An answer given on the card itself (a cable frame's pull, the weights), for a line by its key. */
  readonly sayOn: (line: RoofLineKey, said: FloorSaid) => void;
  readonly like: (material: RoofMaterial) => void;
  /**
   * The beams' spacing, one Undo step: the first beam and their run stay as tapped, else they run along
   * the roof's first edge from its first corner.
   */
  readonly beams: (everyM: number) => void;
  readonly clampRange: (fromMm: number, toMm: number) => void;
  /** The panels' frame height from their datasheet, mm, on the asked line's panel kinds: one Undo step. */
  readonly frameMm: (mm: number) => void;
  /** *I have a lab paper*: its number, and the roof read as fibre cement. */
  readonly labPaper: (number: string) => void;
  /** *Plan a new metal sheet*: the roof becomes one in this design. */
  readonly newSheet: (line: RoofLineKey) => void;
  readonly openMaker: (ready: SteelMakerFrame) => void;
  readonly addMaker: (typed: MakerTyped) => void;
  /** The company's frames read again, after they could not be read. */
  readonly makersAgain: () => void;
  readonly openFloor: () => void;
  /**
   * A note's button: opens the place it is answered (`steelNoteSetOf`). The floor's sheet and a question
   * go back to the notes once closed; the card and the feet's sheet do not.
   */
  readonly setNote: (note: SteelCardNote) => void;
  readonly floorRoof: (roof: string) => void;
  readonly floorSaid: (said: FloorSaid) => void;
  readonly openFrame: (frame: SteelFrameSheet) => void;
  readonly pergolaSaid: (change: { readonly spanM?: number; readonly rain?: PergolaRain }) => void;
  readonly raise: () => void;
  readonly fitRibs: () => void;
  /** *Use rails* on the rows with points off the ribs: the card, rails picked, for the person's yes. */
  readonly useRails: () => void;
  /** To the Panels step, where the rows are turned, closed up or moved with its own acts. */
  readonly toPanels: () => void;
  /** *Move this row*: the same, with that panel row picked there. */
  readonly toRow: (row: string) => void;
  /** With no lightning rod yet: the same, one waiting for its place there; *Done* leads back to it. */
  readonly toRod: () => void;
  /**
   * *An engineer draws it* for rows no frame holds (plan edge 214): marks them, one Undo step; the yes
   * stops waiting on them. A row moved in Panels asks again.
   */
  readonly engineerDraws: (rows: readonly string[]) => void;
  /** *Show*: the first moved leg, picked on the steel. */
  readonly lookFeet: () => void;
  readonly feetSeen: () => void;
  /** *Put a beam over it*: one Undo step. */
  readonly beamOver: () => void;
  /** Taps on the 3D mark this of the floor, over the sheet open now; *Done* (`close`) comes back to it. */
  readonly openTap: (tap: SteelTapView['tap']) => void;
  /** A tap on the map while taps run: `true` while they run, whether it landed on a roof or not. */
  readonly tapAt: (sight: SightAt) => boolean;
  /**
   * Undo while taps run: the first of a line that waits goes, `true`; `false` where nothing waits, so
   * the design's own Undo takes the last tap kept.
   */
  readonly tapBack: () => boolean;
}

/** The card's questions and sheets, and their acts. */
export interface SteelRoofsScreen {
  readonly ask: SteelAskView | null;
  readonly floor: SteelFloorView | null;
  readonly maker: {
    readonly ready: SteelMakerFrame;
    readonly adding: boolean;
    readonly failed: boolean;
    /** The market's pack has the rail a maker's frame stands on; without it nothing can be kept. */
    readonly addable: boolean;
  } | null;
  readonly feet: SteelThingsView | null;
  readonly pergola: SteelPergolaView | null;
  readonly ribs: SteelRibsView | null;
  /** Taps on the 3D, while a kind runs; `null` while none does. */
  readonly tap: SteelTapView | null;
  /** More's items: a pergola and points with no rib stand in the steel chosen. */
  readonly more: { readonly pergola: boolean; readonly ribs: boolean };
  readonly moves: SteelRoofMoves;
}
