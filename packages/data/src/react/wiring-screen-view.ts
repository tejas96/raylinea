import type {
  BoxId,
  CableName,
  CablePoint,
  GroundPoint,
  OfferPick,
  PanelAt,
  ScreenPoint,
  StringId,
  StringOnBox,
  WiredThing,
  WiringCheck,
  WiringFault,
  WiringNumber,
} from '@raylinea/domain';
import type { EarthPitStands, Touched } from '@raylinea/domain/studio-kernel';
import type { WiringChanged } from './use-wiring-changed';
import type { InverterNamed, ModelRow, OfferView } from './wiring-offer-shown';
import type {
  BoxCardView,
  BoxesView,
  CableCardView,
  FaultRow,
  FaultShown,
  FreeView,
  LoadView,
  MoveView,
  NumberView,
  PhasesView,
  PlaceView,
  RemoveView,
  StringCardView,
  StringChip,
  StringRow,
} from './wiring-parts-shown';
import type { WiringPress } from './wiring-touch';

/**
 * What the Wiring step shows (`T-M05-006`), as values: the offer, the bar at rest, and the one part that
 * stands at the foot over it. The page says the words.
 */

export interface WiringBarView {
  /** `null` for several of different size. */
  readonly inverter: InverterNamed | null;
  readonly count: number;
  readonly acKw: number;
  readonly strings: number;
  readonly metres: number | null;
  readonly coming: boolean;
  /** Panels on no string, that nobody chose to leave out. */
  readonly free: number;
  /** The worst red fault: it holds the way on. */
  readonly red: FaultShown | null;
  /** All that is wrong, red and amber. */
  readonly faults: number;
  /** The cables could not be worked out. */
  readonly failed: boolean;
}

/** What the step says in the bar's place. */
export type WiringSaid =
  | { readonly kind: 'no_panels' }
  /** × on the offer, or a reader who may only look: no wiring. */
  | { readonly kind: 'none'; readonly panels: number; readonly choose: boolean }
  /** A wiring stands, and followed the panels while another step was in hand (`E05`). */
  | ({ readonly kind: 'changed' } & WiringChanged);

/** A check, and whether a press on it leads this person anywhere. */
export interface CheckRow {
  readonly check: WiringCheck;
  readonly leads: boolean;
}

export type WiringFootShown =
  | { readonly kind: 'meter'; readonly pending: boolean; readonly failed: boolean }
  | { readonly kind: 'offer'; readonly offer: OfferView }
  | {
      readonly kind: 'models';
      readonly models: readonly ModelRow[] | null;
      readonly nth: number | null;
      readonly failed: boolean;
    }
  | { readonly kind: 'string'; readonly string: StringCardView }
  | { readonly kind: 'strings'; readonly strings: readonly StringRow[]; readonly free: number }
  | { readonly kind: 'box'; readonly box: BoxCardView }
  | { readonly kind: 'boxes'; readonly boxes: BoxesView }
  | { readonly kind: 'remove'; readonly remove: RemoveView }
  | { readonly kind: 'place'; readonly place: PlaceView }
  | { readonly kind: 'cable'; readonly cable: CableCardView }
  | { readonly kind: 'move'; readonly move: MoveView }
  | { readonly kind: 'number'; readonly number: NumberView }
  | { readonly kind: 'free'; readonly free: FreeView }
  /** `count`: so many inverters stand, so one alone is not numbered. */
  | { readonly kind: 'faults'; readonly faults: readonly FaultRow[]; readonly count: number }
  | {
      readonly kind: 'checks';
      readonly checks: readonly CheckRow[];
      readonly faults: readonly FaultRow[];
      readonly count: number;
    }
  /** `has` null: nobody told yet. */
  | { readonly kind: 'diesel'; readonly has: boolean | null }
  /** How many pits stand. */
  | { readonly kind: 'earth'; readonly pits: number }
  | {
      readonly kind: 'phases';
      readonly phases: PhasesView;
      readonly pending: boolean;
      readonly failed: boolean;
    }
  | {
      readonly kind: 'load';
      readonly load: LoadView;
      readonly pending: boolean;
      readonly failed: boolean;
    }
  | { readonly kind: 'renew'; readonly strings: readonly StringChip[] };

export interface WiringMoves {
  readonly choose: () => void;
  /** *Got it*: what the panels did to the strings was read. */
  readonly seen: () => void;
  /** *New wiring*: asks first what of a person's own strings stays. */
  readonly renew: () => void;
  readonly closeOffer: () => void;
  readonly pick: (pick: OfferPick) => void;
  /** The yes: one Undo step. */
  readonly use: () => void;
  readonly phase: (phases: 1 | 3) => void;
  readonly phaseLater: () => void;
  readonly phaseAsk: () => void;
  readonly toPanels: () => void;
  readonly retry: () => void;
  /** A thing touched on the house or on the bar. */
  readonly openString: (id: StringId) => void;
  readonly openBox: (id: BoxId) => void;
  /** The inverter's name: its card, or the card of all of them. */
  readonly openInverters: () => void;
  readonly openStrings: () => void;
  readonly openCable: (cable: CableName | null) => void;
  readonly openChecks: () => void;
  readonly openEarth: () => void;
  readonly openFree: () => void;
  readonly openModels: (one: BoxId | null) => void;
  readonly openPlace: (to: StringOnBox) => void;
  readonly openMove: (thing: WiredThing | { readonly of: 'all' }) => void;
  readonly openNumber: (number: WiringNumber) => void;
  readonly openRemove: (box: BoxId) => void;
  /** What puts a fault right: the part of the step where a person does it. */
  readonly openFault: (fault: WiringFault) => void;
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
  readonly freePut: (how: 'join' | 'more' | 'bigger' | 'leave' | 'away') => void;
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
  readonly movePit: (pit: EarthPitStands, at: GroundPoint) => void;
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

/** A finger on the house while the step is in hand (`use-wiring-press.ts`). */
export interface WiringPressing {
  /**
   * What the press takes in hand, and how far its middle lies from the finger; `null` where the press is
   * the camera's.
   */
  readonly grab: (
    press: WiringPress,
  ) => { readonly what: 'paint' | 'dot' | 'carry' | 'dig'; readonly off: ScreenPoint } | null;
  readonly dragTo: (press: WiringPress) => void;
  /** The finger let go: one Undo step. A press that never moved is a tap on what it took. */
  readonly drop: (moved: boolean) => void;
  /** The press was taken away: all as it was. */
  readonly putBack: () => void;
  /** `true` while the step takes each tap on the house. */
  readonly tapAt: (press: WiringPress) => boolean;
  /** What a press of the mouse would do there. */
  readonly over: (press: WiringPress) => 'open' | 'hold' | null;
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
  /** The step that sent a person here to move an inverter: *Done* leads back to it. */
  readonly leadsBack: boolean;
  readonly moves: WiringMoves;
  readonly press: WiringPressing;
}
