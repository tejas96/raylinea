import type {
  GroundPoint,
  KnownHold,
  MoreRoom,
  PanelFilter,
  PanelLie,
  PanelNumber,
  PanelPickerPage,
  PanelPickerState,
  Read,
  RoofName,
  RoofNumber,
  SightAt,
  StoodThing,
} from '@raylinea/domain';
import type { PanelCardView, PanelWayPick } from './panel-card-view';
import type { PanelCutView } from './panel-cut-view';
import type { PanelOffered } from './panel-kind-of';
import type { ShutView, WayView, WhyView } from './panel-place-view';
import type { AddMoves, AddView } from './panels-add-view';
import type { RowsListed } from './panels-rows-view';
import type { SafetyDrawView, SafetyItemView, SafetyMoves, SafetyView } from './panels-safety-view';
import type { PanelsSunView, SunMoves } from './panels-sun-view';
import type { PointerScale } from './roof-step-view';
import type { RowInBar, RowMoves } from './row-hand-view';
import type { PanelMark } from './use-panel-catalog';

/**
 * The Panels step's view model: what the screen draws and what each act does. The
 * screen renders it; every decision is made in `use-panels-step.ts` over domain's builders.
 */

/** A panel on the picker's shelf. */
export interface PanelCard extends PanelOffered {
  /**
   * How many fit on the design's roofs as they are laid now; `null` while it is worked out
   * (`counting`), for a panel whose size is not known, and on a roof so big that only the panel
   * picked is counted.
   */
  readonly fits: number | null;
  /** More of it stand now: laid again with the walkway and the gaps as they are, the rows hold fewer. */
  readonly fewer: boolean;
  readonly counting: boolean;
  /** The size they make, as the screen shows a size; `null` with no count. */
  readonly kwp: number | null;
  /** Its watts, its length and its width are known: it can be laid. */
  readonly sized: boolean;
}

/** The picker: one shelf of panels to pick one from, its filter, and one panel's numbers. */
export interface PanelPicker {
  readonly state: PanelPickerState;
  /** The catalog's own read; where it failed the design's panel still stands on the shelf. */
  readonly read: Read<readonly PanelOffered[]>;
  readonly cards: readonly PanelCard[];
  /** The search or a filter is on. */
  readonly narrowed: boolean;
  readonly picked: PanelCard | null;
  /** How many panels the filter keeps, and how many there are; `null` until counted. */
  readonly matching: number | null;
  readonly whole: number | null;
  readonly hasMore: boolean;
  readonly loadingMore: boolean;
  /** The marks a person may ask for; one no panel of the catalog carries rests. */
  /** Each mark the market badges a panel with; `ownAlone`: only the panel in this design carries it. */
  readonly marks: readonly (PanelMark & { readonly ownAlone: boolean })[];
  /** The mark this customer's incentive asks for, so those panels come first; `null` for none. */
  readonly first: string | null;
  /** Every mark the incentive or net metering asks for: a panel without one says so. */
  readonly asked: readonly string[];
  /** A mark net metering asks for that no panel of the catalog carries. */
  readonly unmarked: string | null;
  /** The technologies of the panels read so far, for the filter's chips. */
  readonly technologies: readonly string[];
  /** The picked panel's numbers the datasheet lacks, and those a person filled in here. */
  readonly missing: readonly PanelNumber[];
  readonly filled: readonly PanelNumber[];
  /** A number as its box means it: a loss per degree typed without its minus is read with it. */
  readonly meant: (number: PanelNumber, typed: number) => number;
}

/** The design's panels in one line: the pill at the foot. */
export interface PanelsTotal {
  readonly count: number;
  /** Their size, as the screen shows a size. */
  readonly kwp: number;
  /** The design's main panel, which the pill names. */
  readonly panel: PanelOffered | null;
  /** What they make in a year, as it is shown; `null` where the place's energy is not known. */
  readonly kwh: number | null;
  /** The energy is being worked out: for the first time (`kwh` is `null`), or again after a change. */
  readonly energyComing: boolean;
  /** A roof drawn since, with no panel and no word on it; `null` with none. */
  readonly empty: { readonly roof: string; readonly name: RoofName } | null;
}

/** The roof waits for a tap where people come up, and what that place opens. */
export interface WayUpShown {
  /** Each place shown so far, on the roof it was shown on. */
  readonly places: readonly { readonly roof: string; readonly at: GroundPoint }[];
  /** `tap`: none yet; `looking`: the way from it is worked out; else how many panels it does not reach. */
  readonly said: 'tap' | 'looking' | { readonly shut: number };
}

/**
 * Where another step opens for a reason the Panels step named: that roof, or that thing, picked; on the
 * roof's sheet, the length of one of its sides, or one of its numbers.
 */
export type ChangeAt =
  | { readonly roof: string; readonly side?: number; readonly number?: RoofNumber }
  | { readonly thing: string }
  | { readonly stood: StoodThing }
  | { readonly step: 'objects' };

export interface PanelsMoves {
  /** Into the step that can change what is in the way; *Back to Panels* leads here again. */
  readonly changeAt: (at: ChangeAt) => void;
  /** *Back to Panels*, and *Look* in another step: this step, on its question where one waits. */
  readonly comeBack: () => void;
  /** The question over the panels that no longer fit. */
  readonly openCut: () => void;
  /** Out of the design; into free places; or over the thing that stands there. */
  readonly takeOut: () => void;
  readonly placeElsewhere: () => void;
  readonly raiseRows: () => void;
  /** The catalog's newer numbers are the design's, one Undo step; or the note about them is seen. */
  readonly useNews: () => void;
  readonly newsSeen: () => void;
  /** Another step's note about them, seen: it comes again once the number changes. */
  readonly cutSeen: () => void;
  /** The card opens on a fresh offer: for every roof, or for the one named. */
  readonly openCard: (roof?: string) => void;
  /** The same card on the rows that stand: their layout, for every roof or for one. */
  readonly changeLayout: () => void;
  readonly changeOn: (roof: string | null) => void;
  /** The rows a person changed stay, or go with the others. */
  readonly keepRows: (keep: boolean) => void;
  /** The panel stays the one it is: the change picked for it goes. */
  readonly keepPanel: () => void;
  /** How the rows of every flat roof lie. */
  readonly pickLie: (lie: PanelLie) => void;
  /** How the flat roofs hold their panels: each where its material allows it. */
  readonly pickHold: (hold: KnownHold) => void;
  /** Upright, sideways or whichever fits the most, on every sloped roof. */
  readonly pickWay: (way: PanelWayPick) => void;
  /** Panels go on the shady places too, on every roof of the card. */
  readonly useShady: () => void;
  /** A side of a sloped roof turned on or off; the last one on stays on. */
  readonly toggleSide: (key: string) => void;
  /** How many panels, from the slider or the box. */
  readonly wantPanels: (count: number) => void;
  /** The size typed, in kWp. */
  readonly wantKwp: (kwp: number) => void;
  readonly typeHowMany: (on: boolean) => void;
  readonly showLines: (open: boolean) => void;
  /** The ways to make more room, or back to the offer; and the one looked at. */
  readonly showMore: (open: boolean) => void;
  readonly pickMore: (way: MoreRoom) => void;
  /** A rail along every open edge of the roofs on offer: the card is worked out again with it. */
  readonly railOffer: () => void;
  /** Into the Roof step, to measure the sides traced from a photo. */
  readonly measureRoof: () => void;
  /** The one button beside the reason a place is empty. */
  readonly whyAct: () => void;
  readonly openWay: () => void;
  /** The line that says how many nobody can reach is put aside, until their number is another. */
  readonly leaveShut: () => void;
  /** Opens the way: the rows move apart, else the fewest panels come out. */
  readonly clearWay: () => void;
  /** The yes: the panels on offer are the design's, one Undo step. */
  readonly place: () => void;
  /** Show where people come up: the roof waits for a tap. */
  readonly openWayUp: () => void;
  /** A roof with no panel stays so: the studio asks no more. */
  readonly leaveEmpty: (roof: string) => void;
  /**
   * A tap on the model, and what lies within a finger round it (none of a mouse); `true` when the
   * step used it.
   */
  readonly tapAt: (sight: SightAt, near: readonly SightAt[], scale?: PointerScale) => boolean;
  /** Every row in one list; and several rows picked at once. */
  readonly openRows: () => void;
  readonly openMany: () => void;
  readonly openPicker: () => void;
  readonly pickPanel: (key: string) => void;
  readonly pickerPage: (page: PanelPickerPage) => void;
  readonly filter: (to: Partial<PanelFilter>) => void;
  readonly toggleFilter: () => void;
  readonly clearFilter: () => void;
  /** The phone's search box opens, or closes with its words let go. */
  readonly search: (open: boolean) => void;
  readonly morePanels: () => void;
  /** A number the datasheet lacks, typed: this design's copy, never the catalog's. */
  readonly fillFact: (fact: PanelNumber, value: number | null) => void;
  /** The panel picked is the one the step lays with. */
  readonly usePanel: () => void;
  /** A panel just added to the catalog is picked on the shelf. */
  readonly panelAdded: (key: string) => void;
  /** What could not be read or worked out is asked again. */
  readonly retry: () => void;
  /** Done with what stands on top, or its ×: back to the Structure step where that asked for it. */
  readonly close: () => void;
  /** The same for Measure, which takes the foot in this step: never into another. */
  readonly clear: () => void;
  /** The phone's back and Esc; `false` with nothing open. */
  readonly back: () => boolean;
  /** Another step is taken: what is open here closes. */
  readonly leave: () => void;
}

/** What the catalog says now of a panel of the design: newer numbers, or nobody sells it any more. */
export interface PanelsNews {
  readonly what: 'numbers' | 'ended';
  readonly brand: string;
  readonly watt: number | null;
}

export interface PanelsScreen {
  /** Told once, until it is seen; `null` with none. */
  readonly news: PanelsNews | null;
  /** The Panels step is in hand. */
  readonly here: boolean;
  /** Something of the step stands open at the foot. */
  readonly footOpen: boolean;
  /** Something stands open beside its tool, which holds the foot on a phone: the list, or + . */
  readonly besideOpen: boolean;
  /** Why the place pressed is empty; `null` while nothing is asked, and until it is read. */
  readonly why: WhyView | null;
  /** The way a person walks, shown on the roof; `null` while it is not. */
  readonly way: WayView | null;
  /** What nobody can reach; nothing too once a person put that line aside. */
  readonly shut: ShutView;
  /** Safety and free space; what waits to be put on the roof; and the one picked: `null` while closed. */
  readonly safety: SafetyView | null;
  readonly draw: SafetyDrawView | null;
  readonly item: SafetyItemView | null;
  readonly safetyMoves: SafetyMoves;
  /** The card that offers a layout; `null` while it is closed. */
  readonly card: PanelCardView | null;
  readonly picker: PanelPicker | null;
  /** The question over the panels that no longer fit; `null` while it is closed. */
  readonly cut: PanelCutView | null;
  /** How many placed panels no longer fit, in any step. */
  readonly cutCount: number;
  /** The inverter or the battery that stands in their place, in any step. */
  readonly cutStood: StoodThing | null;
  /** Another step says it: the number changed there and the person has not seen it yet. */
  readonly cutNote: boolean;
  /** Another step was opened from here: *Back to Panels* stands there. */
  readonly leadsBack: boolean;
  readonly wayUp: WayUpShown | null;
  /** The sun on each panel, or on the whole roof; `null` while its card is closed. */
  readonly sun: PanelsSunView | null;
  readonly sunMoves: SunMoves;
  /** Every row in one list; `null` while it is closed. */
  readonly list: RowsListed | null;
  /** How many rows the design holds. */
  readonly rowCount: number;
  /** The one row lit in the list and on the roof, by id; `null` with none, or with several. */
  readonly rowLit: string | null;
  /** Several rows are picked: a press draws a box over them. */
  readonly picking: boolean;
  /** Panels added by hand; `null` while its card is closed. */
  readonly add: AddView | null;
  readonly addMoves: AddMoves;
  /** The rows in hand; `null` with none. */
  readonly row: RowInBar | null;
  readonly rowMoves: RowMoves;
  /** The company's catalog holds no panel at all, or could not be read. */
  readonly catalog: 'coming' | 'stocked' | 'empty' | 'failed';
  readonly total: PanelsTotal;
  /** What the reader's role allows of the catalog: a panel of their own added, and its price. */
  readonly rights: { readonly adds: boolean; readonly prices: boolean };
  readonly moves: PanelsMoves;
}
