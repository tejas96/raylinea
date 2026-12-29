import type { BomName } from './bom';
import type { CompanyCase } from './cables';
import type { CableMarked, LinePart, MadePart } from './drawing-electric';
import type { SafetyWords } from './drawing-safety-words';
import type { DesignLine } from './shown-bom';

/** What the electrical drawings say. The words are `@raylinea/i18n`'s: the drawing only places them. */

/** The signs a legend names. */
export type SymbolName =
  | 'panel'
  | 'isolator'
  | 'breaker'
  | 'fuse'
  | 'rccb'
  | 'relay'
  | 'surge'
  | 'earth'
  | 'meter'
  | 'battery'
  | 'optimiser'
  | 'small'
  | 'several';

/** The single line diagram itself. */
export interface LineWords {
  readonly down: string;
  /** Strings by their numbers, and how many they are. */
  readonly strings: (numbers: string, many: number) => string;
  /** AC lines of small inverters, by the same numbers. */
  readonly lines: (numbers: string, many: number) => string;
  /** `15 panels`; of more than one string, `12 × 15 panels`. */
  readonly panels: (strings: number, each: readonly [least: number, most: number]) => string;
  readonly input: (number: number) => string;
  readonly inverters: (numbers: string, many: number) => string;
  /** Combiners by their numbers; `null`: the only one. */
  readonly combiners: (numbers: string | null) => string;
  /** The box before an inverter. */
  readonly dcBox: string;
  /** Boards by their numbers; `null`: the only one. */
  readonly acBox: (numbers: string | null) => string;
  readonly mainBox: (numbers: string | null) => string;
  /** In its own box: its make, and its power. */
  readonly made: (part: MadePart) => readonly [name: string, rating: string];
  /** Beside its sign: its kind, its amps, or both. */
  readonly beside: (part: LinePart) => string;
  readonly case: (kind: CompanyCase) => string;
  readonly netMeter: string;
  /** The street; `null`: its volts are not known, or not its low ones. */
  readonly grid: (volts: number | null) => string;
  readonly house: string;
  readonly diesel: string;
  readonly internet: string;
  /** Where the diagram ends at a transformer. */
  readonly highVoltage: string;
}

/** A list: its name, and what stands over each column. */
export interface ListWords<Column extends string> {
  readonly title: string;
  readonly heads: Readonly<Record<Column, string>>;
}

/** The lists beside the diagram. */
export interface LineListWords {
  readonly parts: ListWords<'number' | 'part' | 'rating'>;
  /** A row of it: what the part is, with how many, and what is written on it. */
  readonly part: (part: LinePart, many: number) => readonly [name: string, rating: string];
  readonly strings: ListWords<'string' | 'panels' | 'input' | 'short' | 'power' | 'loss'>;
  /** The name of that list where all of them are lines of small inverters. */
  readonly lines: string;
  /** Over the volts at this air: `At 3 °C`. */
  readonly voltsAt: (celsius: number) => string;
  readonly boxes: ListWords<'inverter' | 'make' | 'strings' | 'dc' | 'ac' | 'ratio'>;
  readonly kinds: ListWords<'make' | 'power' | 'open' | 'short' | 'works' | 'current'>;
  readonly models: ListWords<'make' | 'volts' | 'input' | 'ac'>;
  /** Where the sheet has no room for the cables. */
  readonly seeCables: string;
  readonly signs: {
    readonly title: string;
    readonly who: readonly string[];
    readonly lines: readonly string[];
  };
  readonly symbols: Readonly<Record<SymbolName, string>>;
}

/** The facts in the column of the diagram. */
export interface LineFactWords {
  readonly panel: string;
  readonly inverter: string;
  readonly plant: string;
  readonly names: Readonly<
    Record<
      | 'make'
      | 'power'
      | 'openShort'
      | 'worksCurrent'
      | 'dcVolts'
      | 'input'
      | 'ac'
      | 'many'
      | 'ratio'
      | 'supply'
      | 'load'
      | 'limit'
      | 'level',
      string
    >
  >;
  readonly watts: (watt: number, bothSides: boolean) => string;
  readonly volts: (volts: number, digits?: number) => string;
  readonly amps: (amps: number, digits?: number) => string;
  readonly works: (what: {
    readonly fromV: number;
    readonly toV: number;
    readonly mostV: number;
  }) => string;
  readonly takes: (amps: number, short: number | null) => string;
  readonly gives: (kilowatts: number | null, amps: number | null) => string;
  readonly times: (value: number) => string;
  /** `null`: not known. */
  readonly supply: (of: { readonly phases: 1 | 3; readonly volts: number } | null) => string;
  readonly noGrid: string;
  readonly askLevel: string;
}

/** What a person has to know who reads the diagram. */
export interface LineNoteWords {
  /** No string has a fuse: so many stand on one input at the most. */
  readonly noFuse: (strings: number) => string;
  readonly stops: string;
  readonly lightning: string;
  readonly inside: string;
  readonly leak: string;
  /** Where the DC box stands: the design has no place of its own for it. */
  readonly dcBox: string;
  readonly earth: (pits: readonly ('panels' | 'inverter' | 'lightning')[]) => string;
  readonly load: string;
  readonly checked: string;
}

/** A cable as the BOM orders it. */
export interface OrderedCable
  extends Pick<DesignLine, 'qty' | 'wastage' | 'by' | 'order' | 'unit' | 'ownUnit' | 'counts'> {
  readonly name: Extract<BomName, { readonly of: 'part' }>;
  /** The size of the drawings, where the BOM has another. */
  readonly drawn: string | null;
}

/** The cables, on the diagram and in their own list. */
export interface CableWords {
  readonly list: ListWords<'cable' | 'way' | 'size' | 'made' | 'metres' | 'loss' | 'pipe'>;
  readonly goes: (goes: CableMarked['goes']) => string;
  /** The way of some earth wires, with how many there are. */
  readonly wires: (way: string, count: number) => string;
  /** Its size; `null`: not known. */
  readonly size: (made: CableMarked['made']) => string;
  readonly made: (made: CableMarked['made']) => string;
  readonly metres: (metres: number) => string;
  /** Nothing leads there. */
  readonly lost: string;
  readonly percent: (percent: number | null) => string;
  readonly pipe: (pipe: CableMarked['pipe']) => string;
  /** As the BOM calls it. */
  readonly bought: (name: OrderedCable['name']) => string;
  /** How its lengths are measured. */
  readonly under: string;
  readonly order: ListWords<'cable' | 'qty' | 'wastage' | 'order'> & {
    readonly amount: (count: number, unit: string) => string;
    /** The BOM has another size than the drawings. */
    readonly drawn: (cable: string, size: string) => string;
    readonly byHand: (cable: string, amount: string, more: boolean) => string;
    readonly off: (cable: string) => string;
  };
  /** The two cables of a string, as their ends are marked. */
  readonly marks: {
    readonly title: string;
    readonly plus: (nth: number) => string;
    readonly minus: (nth: number) => string;
  };
  readonly rules: Readonly<
    Record<'title' | 'lossDc' | 'lossAc' | 'hot' | 'solar' | 'copper' | 'laying', string>
  > & {
    readonly most: (percent: number) => string;
    readonly hotRoof: (air: number, more: number) => string;
  };
  /** `held`: a saddle holds a pipe each so many metres. */
  readonly notes: (held: number) => readonly string[];
  /** Between two rows of these strings nothing leads: their metres have no such cable. */
  readonly short: (numbers: string) => string;
  /** So many earth wires have no way, and stand in no list. */
  readonly noEarth: (wires: number) => string;
}

/** The strings on the roofs. */
export interface StringWords {
  /** How its numbers are read; `lines`: all of them are lines of small inverters. */
  readonly down: (lines: boolean) => string;
  /** A sheet of the panels that are on none. */
  readonly noString: string;
  readonly title: string;
  /** The list where all of them are lines of small inverters. */
  readonly lines: string;
  readonly row: (nth: number, panels: number, to: string) => string;
  readonly input: (input: string) => string;
  readonly volts: string;
  /** Of some strings, on the hottest and on the coldest day. */
  readonly hotCold: (numbers: string) => string;
  /** The same of all strings of so many panels. */
  readonly hotColdEach: (panels: number) => string;
  /** On a cable that goes on past the sheet. */
  readonly goesTo: (end: string) => string;
  readonly part: string;
  readonly legend: Readonly<Record<'any' | 'plus' | 'minus' | 'line' | 'free', string>> & {
    /** A number on a panel; `line`: that of the small inverter under it. */
    readonly panel: (nth: number, panel: number, line: boolean) => string;
  };
  readonly notes: Readonly<
    Record<'together' | 'connectors' | 'marksLine' | 'seeCables' | 'ends' | 'others', string>
  > & {
    readonly cable: (mm2: number) => string;
    /** The marks of some strings' two cables. */
    readonly marks: (nths: readonly number[]) => string;
    readonly free: (panels: number) => string;
    /** Between two rows of these strings nothing leads. */
    readonly guessed: (numbers: string) => string;
    /** Strings whose panels have no place on the plan. */
    readonly unplaced: (numbers: string) => string;
  };
}

export interface ElectricWords {
  readonly line: LineWords;
  readonly lists: LineListWords;
  readonly facts: LineFactWords;
  readonly notes: LineNoteWords;
  readonly cable: CableWords;
  readonly strings: StringWords;
  readonly safety: SafetyWords;
}
