import type {
  BoxId,
  BoxPlaceRead,
  CableName,
  CablePick,
  FactPath,
  FaultTone,
  InHand,
  NotLaid,
  NumberTyped,
  PlaceRefusal,
  ShortOver,
  StringFault,
  StringFix,
  StringId,
  StringOnBox,
  StringSpan,
  WirePlace,
  WiringAir,
  WiringFault,
  WiringNumber,
  WiringPhase,
} from '@raylinea/domain';
import type { BoardRow, BoxRow } from './wiring-boards-shown';
import type { InverterNamed } from './wiring-inverter-name';
import type { StringOut } from './wiring-string-out';

/**
 * What each part over the bar of the Wiring step shows, as values: the page says the words. A
 * length a cable has not told yet is `null`, and its place waits.
 */

/** A fault, and whether it holds the way on or only warns. */
export interface FaultShown {
  readonly fault: WiringFault;
  readonly tone: FaultTone;
  /** Every inverter has it, so it names none. */
  readonly all: boolean;
  /** So many strings, or inverters, have it in the same way: from 3 on it is one line that names none. */
  readonly many: number;
  /** The inverter model it is about, where another one has the same fault: each has its own line. */
  readonly of: InverterNamed | null;
}

/** A string by its number, in its colour. */
export interface StringChip {
  readonly id: StringId;
  readonly nth: number;
  readonly panels: number;
  readonly fault: StringFault | null;
  /** Red where the fault holds the way on, amber where it only warns; `null` with none. */
  readonly tone: FaultTone | null;
}

/** Where a string ends; `box` is `null` with one inverter: nobody asks which. */
export interface StringWhere {
  readonly box: number | null;
  readonly input: number;
}

/** A place of a string in its row of cells. */
export type StringCell = 'on' | 'room' | 'least' | 'waits' | 'breaks';

export interface StringCardView extends StringChip {
  /** `null` for a line of small inverters: it ends at the AC board. */
  readonly where: StringWhere | null;
  readonly to: BoxId | null;
  /** Of a line: the small inverters on it, and the most panels it takes. */
  readonly line: { readonly units: number; readonly most: number | null } | null;
  readonly cells: readonly StringCell[];
  /** How many fit; `null` while a datasheet does not say. */
  readonly span: Omit<StringSpan, 'volts'> | null;
  readonly volts: { readonly coldV: number; readonly hotV: number } | null;
  /** The strings on its input, its own with them. */
  readonly twins: readonly StringChip[];
  readonly free: number;
  /** It is the one string there is: no other one can give or take a panel. */
  readonly only: boolean;
  /** After a change: every string, or of many only those that gave or took a panel, and how many more did. */
  readonly all: { readonly chips: readonly StringChip[]; readonly more: number } | null;
  readonly fix: StringFix | null;
  /** Where it is red and no length puts it right: what does. */
  readonly out: StringOut | null;
  /** What else is wrong with it, after `fault`; `null` with nothing more. */
  readonly also: { readonly fault: StringFault; readonly tone: FaultTone } | null;
  readonly short: ShortOver | null;
  /**
   * Its ends, by their numbers in the string, where an engineer opened it from *Checks*; `null` elsewhere:
   * the maker picks the ends that need the least cable.
   */
  readonly ends: { readonly plus: number; readonly minus: number } | null;
  /** So many of its panels have an optimiser. */
  readonly optimisers: number;
  /** Opened by its name from a list, and not on the house where it lies. */
  readonly listed: boolean;
  readonly less: boolean;
  readonly more: boolean;
}

export interface StringRow extends StringChip {
  /** `null` for a line of small inverters. */
  readonly where: StringWhere | null;
  /** The phase of a 3-phase meter that a line is on; `null` for one on all of them, and for a string. */
  readonly phase: WiringPhase | null;
  readonly metres: number | null;
}

/** An inverter's picture on the card of all of them. */
export interface BoxTile {
  readonly box: BoxId;
  readonly nth: number;
  readonly kw: number | null;
  readonly strings: readonly StringChip[];
  readonly panels: number;
  readonly fault: FaultShown | null;
}

/**
 * What still works where one of several stops: half, the other one, or the others. `only`: no line comes to
 * the house, and with this one, from 1, all of them stop.
 */
export type StopsLeft = 'half' | 'other' | 'others' | { readonly only: number };

/** The one line over − and +: what the press did, or what would be better. */
export type BoxesNote =
  | {
      readonly kind: 'swapped';
      readonly to: InverterNamed;
      readonly from: InverterNamed;
      readonly keep: string;
    }
  | { readonly kind: 'better'; readonly to: InverterNamed; readonly key: string }
  | { readonly kind: 'refused'; readonly why: NotLaid }
  /** The press could not be worked out. */
  | { readonly kind: 'failed' }
  /** The share came out as the wiring that stands. */
  | { readonly kind: 'same' }
  | { readonly kind: 'fault'; readonly fault: FaultShown };

export interface BoxesView {
  readonly name: InverterNamed | null;
  /** How many there are; while a press is worked out, how many it asked for. */
  readonly count: number;
  readonly boxes: readonly BoxTile[];
  readonly panelKw: number;
  readonly acKw: number;
  readonly stops: StopsLeft | null;
  readonly less: boolean;
  /** `most` with the fewest panels one needs to start: + is dim, and says so. */
  readonly more: true | { readonly most: number; readonly least: number };
  /** From 9 up: a slider between these, and the box to type in, up to the most this roof feeds. */
  readonly slider: {
    readonly from: number;
    readonly to: number;
    readonly typed: NumberTyped;
  } | null;
  readonly working: boolean;
  readonly note: BoxesNote | null;
  /** With too many for a picture of each: the boards they end at; else `null`. */
  readonly boards: {
    readonly rows: readonly BoardRow[];
    /** The ones that stand at a transformer of their own, so no board takes them. */
    readonly boardless: readonly BoxRow[];
  } | null;
}

/** A part of the catalog under each of some panels. */
export interface PartsOffered {
  readonly count: number;
  readonly brand: string;
  readonly model: string;
}

/** An input of an inverter, as its card draws it. */
export interface InputView {
  readonly input: number;
  readonly strings: readonly StringChip[];
  /** A free place on it that something could take. */
  readonly open: StringOnBox | null;
}

export interface BoxCardView {
  readonly box: BoxId;
  /** `null` with one inverter: it needs no number. */
  readonly nth: number | null;
  readonly name: InverterNamed;
  readonly panels: number;
  readonly panelKw: number;
  /** The phase of a 3-phase meter that it is on; `null` for one on all of them, and on a meter of 1 phase. */
  readonly phase: WiringPhase | null;
  readonly inputs: readonly InputView[];
  readonly fault: FaultShown | null;
  readonly count: number;
}

/** A free place of an input, and what could come to it. */
export interface PlaceView {
  /** `null` with one inverter: nobody asks which. */
  readonly box: number | null;
  readonly input: number;
  readonly to: StringOnBox;
  readonly strings: readonly (StringChip & {
    /** The input it is on now, from 1, where it only goes to another of the same inverter; else `null`. */
    readonly now: number | null;
    /** Panels its inverter would then have. */
    readonly after: number;
    readonly refused: PlaceRefusal | null;
  })[];
  /** Panels on no string that would make a new one here. */
  readonly fresh: number | null;
}

export interface CableSizeView {
  readonly mm2: number;
  readonly lossPercent: number;
  readonly state: 'good' | 'loses' | 'cannot';
  readonly picked: boolean;
}

export interface CableCardView {
  readonly cable: CableName;
  readonly string: StringChip | null;
  readonly where: StringWhere | null;
  /** Of a cable that is no string's: where it goes, or that it is a battery's. */
  readonly to: 'meter' | 'board' | 'inverter' | 'battery' | null;
  readonly metres: number | null;
  readonly lossPercent: number | null;
  /** So thick a battery cable that a person must look whether the inverter's battery port takes it. */
  readonly askPort: CablePick | null;
  readonly sizes: readonly CableSizeView[];
  /** A person bent it. */
  readonly bent: boolean;
  /** A person picked its size. */
  readonly sized: boolean;
  /** The strings it is one of: ‹ and › go from one to the next. */
  readonly of: number;
}

export interface MoveView {
  readonly thing: InHand;
  readonly nth: number | null;
  readonly count: number;
  readonly on: WirePlace['on'] | null;
  readonly room: boolean;
  /** Where the hand holds it now, it cannot be. */
  readonly refused: BoxPlaceRead['refused'] | 'no_room';
  /** Where it stands already, something is in its place. */
  readonly blocked: BoxPlaceRead['refused'] | 'walkway';
  readonly warns: BoxPlaceRead['warns'];
  /** What to know of a place with nothing wrong. */
  readonly tip: BoxPlaceRead['tip'] | null;
  /** What a person needs free before it, in metres. */
  readonly walkM: number;
  /** Its wall or its roof is gone: a new place is shown in blue. */
  readonly gone: 'wall' | 'roof' | null;
  /** Made for inside, and it stands in the rain. */
  readonly rain: boolean;
  /** Hours of sun a day; `null` while they are worked out, and for what has none to say. */
  readonly hours: number | null;
  /** The sun is on it for most of the day. */
  readonly full: boolean;
  readonly metres: number | null;
  readonly lossPercent: number | null;
  /** More than a cable should lose: a thicker one is better. */
  readonly loses: boolean;
  /** And no cable is thicker: only a nearer place helps. */
  readonly thickest: boolean;
  /** Its wall or its roof is gone, and the studio's own place for it shows in blue. */
  readonly blue: boolean;
  /** It left the place where it was, or the studio would stand it elsewhere: *Put it back*. */
  readonly back: boolean;
  /** It has not moved since *Move* opened: the line says how. */
  readonly still: boolean;
  /** A cable that a person bent does not go by that bend any more: this move left it behind. */
  readonly unbent: boolean;
  /** The studio's guess of the meter, which nobody said is right. */
  readonly guess: boolean;
  /** Under the finger now, and not let go yet. */
  readonly dragged: boolean;
}

/** A number on its slider, and what it does. */
export interface NumberView {
  readonly number: WiringNumber;
  readonly value: number;
  readonly from: number;
  readonly to: number;
  /** Its box: in the reader's units, past the slider's ends, up to what a design holds. */
  readonly typed: NumberTyped;
  readonly step: number;
  /** What the studio says; `null`: it has no number of its own. */
  readonly ours: number | null;
  /** Nobody said it yet: *Done* takes the value shown. */
  readonly open: boolean;
  readonly path: FactPath | null;
  readonly name: InverterNamed | null;
  /** The panels that fit a string with it. */
  readonly span: readonly [number, number] | null;
  readonly air: WiringAir | null;
  /** Our own number, where the one typed is so far from it that it is said; else `null`. */
  readonly far: number | null;
  /** The hottest day here, which a coldest dawn stays under, °C; `null` for any other number. */
  readonly under: number | null;
}

/** A fault in a list, and whether a press on it leads to where a person puts it right. */
export interface FaultRow extends FaultShown {
  readonly leads: boolean;
}
