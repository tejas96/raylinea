import type {
  BoxId,
  BoxPlaceRead,
  CableName,
  FactPath,
  FaultTone,
  PlaceRefusal,
  RoofNumberTyped,
  StringFault,
  StringFix,
  StringId,
  StringOnBox,
  StringSpan,
  WiredThing,
  WirePlace,
  WiringAir,
  WiringFault,
  WiringNumber,
} from '@raylinea/domain';
import type { NotLaid } from '@raylinea/domain/studio-kernel';
import type { InverterNamed } from './wiring-offer-shown';

/**
 * What each part over the bar of the Wiring step shows (`T-M05-006`), as values: the page says the words. A
 * length a cable has not told yet is `null`, and its place waits.
 */

/** A fault, and whether it holds the way on or only warns. */
export interface FaultShown {
  readonly fault: WiringFault;
  readonly tone: FaultTone;
  /** Every inverter has it, so it names none. */
  readonly all: boolean;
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
  readonly where: StringWhere;
  readonly to: BoxId;
  readonly cells: readonly StringCell[];
  /** How many fit; `null` while a datasheet does not say. */
  readonly span: Pick<StringSpan, 'least' | 'most' | 'never' | 'stop' | 'stopV' | 'breaks'> | null;
  readonly volts: { readonly coldV: number; readonly hotV: number } | null;
  readonly startV: number | null;
  /** The strings on its input, its own with them. */
  readonly twins: readonly StringChip[];
  readonly free: number;
  /** After a change: every string, so each one that gave or took a panel is seen. */
  readonly all: readonly StringChip[] | null;
  readonly fix: StringFix | null;
  /**
   * Its ends, by their numbers in the string, where an engineer opened it from *Checks*; `null` elsewhere:
   * the maker picks the ends that need the least cable.
   */
  readonly ends: { readonly plus: number; readonly minus: number } | null;
  readonly less: boolean;
  readonly more: boolean;
}

export interface StringRow extends StringChip {
  readonly where: StringWhere;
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

/** What still works where one of several stops: half, the other one, or the others. */
export type StopsLeft = 'half' | 'other' | 'others';

/** The one line under − and +: what the press did, or what would be better. */
export type BoxesNote =
  | {
      readonly kind: 'swapped';
      readonly to: InverterNamed;
      readonly from: InverterNamed;
      readonly keep: string;
    }
  | { readonly kind: 'better'; readonly to: InverterNamed; readonly key: string }
  | { readonly kind: 'refused'; readonly why: NotLaid }
  | { readonly kind: 'fault'; readonly fault: FaultShown };

export interface BoxesView {
  readonly name: InverterNamed | null;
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
    readonly typed: RoofNumberTyped;
  } | null;
  readonly working: boolean;
  readonly note: BoxesNote | null;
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

export interface RemoveView {
  readonly box: BoxId;
  readonly nth: number;
  readonly panels: number;
  /** How many panels each of the others would then have; `null`: they cannot take them. */
  readonly after: readonly [number, number] | null;
  readonly others: number;
  /** One bigger inverter that takes all, where the others cannot. */
  readonly bigger: (InverterNamed & { readonly key: string }) | null;
  readonly working: boolean;
}

/** Panels on no string, and the ways to put them to work. */
export interface FreeView {
  readonly panels: number;
  readonly all: number;
  /** The free panels are one, and it joins a string by one lead. */
  readonly join: StringChip | null;
  /** What *Take it away* leaves. */
  readonly stay: number;
  readonly stayKw: number;
  readonly count: number;
  readonly one: 'more' | null;
  readonly bigger: (InverterNamed & { readonly key: string; readonly count: number }) | null;
  readonly working: boolean;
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
  readonly metres: number | null;
  readonly lossPercent: number | null;
  readonly sizes: readonly CableSizeView[];
  /** A person bent it. */
  readonly bent: boolean;
  /** A person picked its size. */
  readonly sized: boolean;
  /** The strings it is one of: ‹ and › go from one to the next. */
  readonly of: number;
}

export interface MoveView {
  readonly thing: WiredThing | { readonly of: 'all' };
  readonly nth: number | null;
  readonly count: number;
  readonly on: WirePlace['on'] | null;
  readonly room: boolean;
  /** Where the hand holds it now, it cannot be. */
  readonly refused: BoxPlaceRead['refused'];
  readonly warns: BoxPlaceRead['warns'];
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
  /** The studio would stand it elsewhere: *Put it back*. */
  readonly back: boolean;
  /** The studio's guess of the meter, which nobody said is right. */
  readonly guess: boolean;
}

/** A number on its slider, and what it does. */
export interface NumberView {
  readonly number: WiringNumber;
  readonly value: number;
  readonly from: number;
  readonly to: number;
  /** Its box: in the reader's units, past the slider's ends, up to what a design holds. */
  readonly typed: RoofNumberTyped;
  readonly step: number;
  /** What the studio says; `null`: it has no number of its own. */
  readonly ours: number | null;
  readonly path: FactPath | null;
  readonly name: InverterNamed | null;
  /** The panels that fit a string with it. */
  readonly span: readonly [number, number] | null;
  readonly air: WiringAir | null;
}

/** A fault in a list, and whether a press on it leads to where a person puts it right. */
export interface FaultRow extends FaultShown {
  readonly leads: boolean;
}

/** The meter has one phase, and the roof is too big for that. */
export interface PhasesView {
  readonly mostKw: number;
  readonly panels: number;
  /** Panels that stay on a meter of one phase; `null`: none can. */
  readonly stay: number | null;
}

/** More than the bill allows. */
export interface LoadView {
  readonly loadKw: number;
  readonly kw: number;
  /** What a person asks the power company for: whole kW, never less than what stands. */
  readonly askKw: number;
  readonly panels: number;
  readonly stay: number | null;
}
