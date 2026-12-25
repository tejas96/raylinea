import type {
  BoxId,
  CableName,
  CablePoint,
  EarthWork,
  FaultTone,
  GroundPoint,
  InHand,
  OfferPick,
  PanelAt,
  StringId,
  StringOnBox,
  Touched,
  WiringCheck,
  WiringNumber,
} from '@raylinea/domain';
import type { SupplySaving } from './use-supply-save';
import type { WiringChanged } from './use-wiring-changed';
import type {
  FreeView,
  LoadView,
  PhasesView,
  RemoveView,
  RenewView,
  ShadeView,
  ShutOffView,
} from './wiring-ask-shown';
import type {
  BatteriesView,
  BatteryCardView,
  BatteryTile,
  HybridView,
} from './wiring-battery-shown';
import type { BoardView } from './wiring-boards-shown';
import type { PitDrawn } from './wiring-drawn';
import type { InverterNamed } from './wiring-inverter-name';
import type { ModelRow, OfferView } from './wiring-offer-shown';
import type {
  BoxCardView,
  BoxesView,
  CableCardView,
  FaultRow,
  FaultShown,
  MoveView,
  NumberView,
  PlaceView,
  StringCardView,
  StringChip,
  StringRow,
} from './wiring-parts-shown';
import type { WiringPressing } from './wiring-pressing';

/**
 * What the Wiring step shows, as values: the offer, the bar at rest, and the one part that
 * stands at the foot over it. The page says the words.
 */

export interface WiringBarView {
  /** `null` for several of different size. */
  readonly inverter: InverterNamed | null;
  readonly count: number;
  readonly acKw: number;
  /** Without the lines of small inverters, which `small` counts. */
  readonly strings: number;
  /** The small inverters under the panels, with their AC lines and the most panels on one. */
  readonly small: {
    readonly units: number;
    readonly lines: number;
    readonly longest: number;
  } | null;
  readonly metres: number | null;
  readonly coming: boolean;
  /** Panels on no string, that nobody chose to leave out. */
  readonly free: number;
  /** The worst red fault: it holds the way on. */
  readonly red: FaultShown | null;
  /** All that is wrong, red and amber. */
  readonly faults: number;
  /** The list says more than the worst fault alone: another fault, or the air a person typed. */
  readonly listed: boolean;
  /** The cables could not be worked out. */
  readonly failed: boolean;
}

/** What the step says in the bar's place. */
export type WiringSaid =
  | { readonly kind: 'no_panels' }
  /** × on the offer, or a reader who may only look: no wiring. */
  | { readonly kind: 'none'; readonly panels: number; readonly choose: boolean }
  /** A wiring stands, and followed the panels while another step was in hand (`E05`). */
  | ({ readonly kind: 'changed' } & WiringChanged)
  /** The weather station or the catalog has other numbers now. */
  | ({ readonly kind: 'news' } & WiringNewsRead)
  /** The panels in shade of a string have a part under them since just now (`E13`). */
  | { readonly kind: 'parts'; readonly count: number; readonly string: StringChip };

/** A check, and whether a press on it leads this person anywhere. */
export interface CheckRow {
  /** Amber where the number is one to look at again; `null`: as it should be. */
  readonly tone: FaultTone | null;
  readonly check: WiringCheck;
  readonly leads: boolean;
}

export type WiringFootShown =
  | ({
      readonly kind: 'meter';
      /** The meter as it was told; `null`: nobody told yet. */
      readonly now: 1 | 3 | null;
      /** It is asked before the first offer; else a person opened it to change it. */
      readonly inOffer: boolean;
    } & SupplySaving)
  /** Its meter's phase may be changed in the card: that is saved on the lead, and may fail. */
  | ({
      readonly kind: 'offer';
      readonly offer: OfferView;
    } & SupplySaving)
  | {
      readonly kind: 'models';
      readonly models: readonly ModelRow[] | null;
      /** One of several changes: its number, and how many others there are. */
      readonly nth: number | null;
      readonly others: number;
      readonly failed: boolean;
    }
  | { readonly kind: 'string'; readonly string: StringCardView }
  /** `small`: small inverters alone stand, so a battery goes to the AC board beside their lines. */
  | {
      readonly kind: 'strings';
      readonly strings: readonly StringRow[];
      readonly free: number;
      readonly small: boolean;
    }
  | { readonly kind: 'box'; readonly box: BoxCardView }
  | { readonly kind: 'boxes'; readonly boxes: BoxesView; readonly near: BoxId | null }
  | { readonly kind: 'remove'; readonly remove: RemoveView }
  | { readonly kind: 'place'; readonly place: PlaceView }
  | { readonly kind: 'cable'; readonly cable: CableCardView }
  | { readonly kind: 'move'; readonly move: MoveView }
  | { readonly kind: 'number'; readonly number: NumberView }
  | { readonly kind: 'free'; readonly free: FreeView }
  | { readonly kind: 'shade'; readonly shade: ShadeView }
  | { readonly kind: 'battery'; readonly battery: BatteryCardView }
  | { readonly kind: 'batteries'; readonly batteries: BatteriesView }
  | { readonly kind: 'hybrid'; readonly hybrid: HybridView }
  | { readonly kind: 'board'; readonly board: BoardView }
  | { readonly kind: 'shut_off'; readonly shutOff: ShutOffView }
  /** `count`: so many inverters stand, so one alone is not numbered. */
  | {
      /** In `faults` the checks are only the air a person typed: it may be what made a string too long. */
      readonly kind: 'faults' | 'checks';
      readonly checks: readonly CheckRow[];
      readonly faults: readonly FaultRow[];
      readonly count: number;
    }
  /** `has` null: nobody told yet. */
  | { readonly kind: 'diesel'; readonly has: boolean | null }
  | { readonly kind: 'earth'; readonly earth: EarthWork }
  | ({
      readonly kind: 'phases';
      readonly phases: PhasesView;
      /** It stands in the offer's own place: nothing fits before it is answered, and × closes the offer. */
      readonly inOffer: boolean;
    } & SupplySaving)
  | ({
      readonly kind: 'load';
      readonly load: LoadView;
    } & SupplySaving)
  | ({ readonly kind: 'renew' } & RenewView);

export interface WiringMoves {
  readonly choose: () => void;
  /** *OK*: what the panels did to the strings was read. */
  readonly seen: () => void;
  /** The numbers of now taken over: one Undo step. ×: the wiring keeps its own. */
  readonly useNews: () => void;
  readonly passNews: () => void;
  /** *New wiring*: asks first what of a person's own strings stays. */
  readonly renew: () => void;
  readonly closeOffer: () => void;
  readonly pick: (pick: OfferPick) => void;
  /** The yes: one Undo step. */
  readonly use: () => void;
  readonly phase: (phases: 1 | 3) => void;
  readonly phaseAsk: () => void;
  readonly toRoof: () => void;
  readonly toPanels: () => void;
  readonly retry: () => void;
  /** A thing touched on the house or on the bar. */
  /** `met`: touched on the house itself, by its panels or its tag. */
  readonly openString: (id: StringId, met?: true) => void;
  readonly openBox: (id: BoxId) => void;
  /** The inverter's name: its card, or the card of all of them. */
  readonly openInverters: (near: BoxId | null) => void;
  readonly openStrings: () => void;
  readonly openCable: (cable: CableName | null) => void;
  readonly openChecks: () => void;
  readonly openFree: () => void;
  readonly openModels: (one: BoxId | null) => void;
  readonly openPlace: (to: StringOnBox) => void;
  readonly openMove: (thing: InHand) => void;
  readonly openNumber: (number: WiringNumber) => void;
  readonly openRemove: (box: BoxId) => void;
  /** The battery of an inverter; `null`: of small inverters alone. */
  readonly openBattery: (box: BoxId | null) => void;
  /** Every battery of the catalog that can be used here. */
  readonly openBatteries: () => void;
  /** The inverters of one board, from 0. */
  readonly openBoard: (board: number) => void;
  /** A battery looked at: the house shows it, and nothing is saved. */
  readonly battery: (tile: Pick<BatteryTile, 'pick' | 'fits'> | 'none') => void;
  /** The yes for the battery looked at, or for none. */
  readonly batteryUse: () => void;
  /** Whether a line comes to the house. */
  readonly offGrid: (offGrid: boolean) => void;
  /** A part under every panel that shuts it off, or small inverters, which do it themselves. */
  readonly shutOff: (how: 'parts' | 'small') => void;
  /** The parts under the panels of a string come off. */
  readonly partsOff: (string: StringId) => void;
  /** What puts a fault right: the part of the step where a person does it. */
  readonly openFault: (shown: FaultShown) => void;
  /** The part a check is about: the number it stands on, its string, its cable. */
  readonly openCheck: (check: WiringCheck) => void;
  readonly openFaults: () => void;
  /** × or Esc: the part on top closes. */
  readonly close: () => void;
  /** *Done*: the bar comes back, or the step that sent a person here. */
  readonly rest: () => void;
  readonly step: (by: 1 | -1) => void;
  readonly fixString: () => void;
  /** A finger goes over panels with a string in hand: they join it, or go off it; saved once `done`. */
  readonly paint: (panels: readonly PanelAt[], on: boolean, done: boolean) => void;
  readonly count: (count: number) => void;
  readonly keepSize: (key: string) => void;
  readonly shareEvenly: () => void;
  readonly model: (key: string) => void;
  readonly take: (string: StringId) => void;
  readonly makeHere: () => void;
  readonly remove: (how: 'share' | 'away' | 'bigger') => void;
  readonly freePut: (how: 'join' | 'more' | 'bigger' | 'small' | 'leave' | 'away') => void;
  /** The shade on a string: a free input of its inverter, a part under each panel in shade, more inverters, or it stays so. */
  readonly shadePut: (how: 'own' | 'parts' | 'more' | 'leave') => void;
  readonly cableSize: (mm2: number | null) => void;
  readonly cableBend: (points: readonly CablePoint[]) => void;
  readonly cableNext: (by: 1 | -1) => void;
  /** The finger holds the thing in hand here; `null` lets it go back where it stood. */
  readonly holdAt: (at: Touched | null) => void;
  /** The finger let go: it stays there. */
  readonly putAt: (at: Touched) => void;
  readonly inside: (inside: boolean) => void;
  /** An arrow key: steps to the right of a person before it, and up a wall or away on a floor. */
  readonly nudge: (right: number, up: number) => void;
  readonly placeOn: (on: 'wall' | 'roof' | 'ground' | 'inside') => void;
  readonly putBack: () => void;
  /** *It is here*: the guessed meter is right. */
  readonly meterRight: () => void;
  readonly setNumber: (value: number) => void;
  readonly numberBack: () => void;
  /** An earth pit dragged to another place on the ground. */
  readonly movePit: (pit: PitDrawn, at: GroundPoint) => void;
  /** Whether a diesel set stands on the site. */
  readonly diesel: (has: boolean) => void;
  readonly swapEnds: (string: StringId) => void;
  readonly fitPhases: (how: 'three' | 'fewer') => void;
  readonly fitLoad: (how: 'ask' | 'fewer') => void;
  readonly renewKeep: (keep: boolean) => void;
  /** The way back (Esc, the phone's back): closes what is open; `false` with nothing open. */
  readonly back: () => boolean;
  readonly leave: () => void;
}

export interface WiringScreen {
  /** The Wiring step is in hand. */
  readonly here: boolean;
  readonly editable: boolean;
  /** The panels there are to wire. */
  readonly panels: number;
  /** What stands at the foot over the bar. */
  readonly foot: WiringFootShown | null;
  readonly footOpen: boolean;
  readonly bar: WiringBarView | null;
  readonly said: WiringSaid | null;
  /** What waits for a person's look: the amber dot in the step list. */
  readonly toCheck: number;
  /** A press for a new share of the roof came to nothing: it cannot be, it could not be worked out, or it is the one that stands. */
  readonly notShared: 'refused' | 'failed' | 'same' | null;
  /** The step that sent a person here to move an inverter: *Done* leads back to it. */
  readonly leadsBack: boolean;
  readonly moves: WiringMoves;
  readonly press: WiringPressing;
}

/** What the weather station or the catalog says now beside the wiring that stands. */
export interface WiringNewsRead {
  /** The coldest dawn as it is known now, with the one the strings are cut for; `null`: the same. */
  readonly cold: { readonly nowC: number; readonly wasC: number } | null;
  /** The same of the hottest day: it lowers the volts of a string. */
  readonly hot: { readonly nowC: number; readonly wasC: number } | null;
  /** So many of its inverters' datasheets have other numbers. */
  readonly sheets: number;
}
