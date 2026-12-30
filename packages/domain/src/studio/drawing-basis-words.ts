import type { EngineerListFrame } from './steel-engineer';
import type { EngineerStart } from './steel-engineer-starts';
import type { CablePick } from './wiring-cable-size';
import type { WiringCheck } from './wiring-check-kinds';
import type { YearLossName } from './year-loss';

/** What the design basis report says beside what the drawings say. */

/** The parts of the report that lines of *Checks* stand in. */
export type BasisChecks = 'strings' | 'cables' | 'earth' | 'starts';

/**
 * Where each line of *Checks* stands, and in what order; `null`: it says how to build, or the report has a row of its
 * own for it.
 */
const CHECK_IN = {
  volts: 'strings',
  no_rule: 'strings',
  input: 'strings',
  small: 'strings',
  parts: 'strings',
  fuse: 'strings',
  dc_cable: 'cables',
  combiners: 'cables',
  battery_cable: 'cables',
  ac_cable: 'cables',
  hot_cable: 'cables',
  breaker: 'cables',
  breaker_strength: 'cables',
  inside_metres: 'cables',
  earth: 'earth',
  surge_dc: 'earth',
  surge_ac: 'earth',
  leak: 'earth',
  la_low: 'earth',
  panel_guess: 'starts',
  ...{ cold: null, phases: null, no_load: null, no_meter: null, export: null, salt: null },
  ...{ dc_box: null, dc_switch: null, dc_inside: null, ac_switch: null, lock_switch: null },
  ...{ battery_place: null, battery_apart: null, cloudy: null, solar_meter: null, relay: null },
  ...{ bridge: null, ground: null, joins: null, panel_bars: null, diesel: null },
} as const satisfies Readonly<Record<WiringCheck['kind'], BasisChecks | null>>;
type CheckKind = keyof typeof CHECK_IN;

export type BasisCheck = WiringCheck & {
  readonly kind: {
    [Kind in CheckKind]: (typeof CHECK_IN)[Kind] extends null ? never : Kind;
  }[CheckKind];
};

/** The lines of one part, in its order. */
export const checksIn = (
  checks: readonly WiringCheck[],
  part: BasisChecks,
): readonly BasisCheck[] =>
  Object.entries(CHECK_IN).flatMap(([kind, where]) =>
    where === part ? checks.filter((check): check is BasisCheck => check.kind === kind) : [],
  );

/** The parts of the report, in their order. */
export const BASIS_GROUPS = [
  ...(['project', 'place', 'equipment', 'strings', 'cables'] as const),
  ...(['earth', 'steel', 'energy', 'starts', 'codes'] as const),
] as const;
export type BasisGroup = (typeof BASIS_GROUPS)[number];

export type BasisName =
  | 'toGrid'
  | 'coldest'
  | 'hottest'
  | 'sea'
  | 'heat'
  | 'mostVolts'
  | 'mostFuse'
  | 'inString'
  | 'rods'
  | 'frame'
  | 'steel'
  | 'strength'
  | 'performance'
  | 'losses'
  | 'fall'
  | 'none';

/** The cables that stand together in the report. */
export type BasisCable = 'dc' | 'combiner' | 'battery' | 'ac' | 'earth';

/** Who says a value. */
export type BasisFrom =
  | 'told'
  | 'pin'
  | 'design'
  | 'typed'
  | 'noStation'
  | 'farStations'
  | 'panelSheet'
  | 'inverterSheet'
  | 'measured'
  | 'engineer'
  | 'estimate'
  | 'report'
  | 'starts';

/** A weather station, and who published what it measured. */
export interface StationFrom {
  readonly station: string;
  readonly km: number;
  readonly source: string;
}

/**
 * How a station's air is taken: `moved`: changed for the height of the site; `unmoved`: one of the two heights is not
 * known, so it could not be; `far`: the station is far off, so its air is only a start value.
 */
export type StationHow = 'as_measured' | 'moved' | 'unmoved' | 'far';

export interface BasisWords {
  readonly groups: Readonly<Record<BasisGroup, string>>;
  readonly names: Readonly<Record<BasisName, string>>;
  readonly from: Readonly<Record<BasisFrom, string>> & {
    /** A code of the market, and who printed its table. */
    readonly code: (code: string, source: string) => string;
    readonly station: (of: StationFrom, how: StationHow) => string;
    /** Typed by hand, and much warmer than the dawn of the station. */
    readonly typedWarm: (stationC: number) => string;
    /** The first and the last year of the weather that the energy is worked out on. */
    readonly weather: (years: { readonly from: number; readonly to: number }) => string;
  };
  /** How much may go out to the grid; `null`: all of it. */
  readonly toGrid: (kw: number | null) => string;
  readonly celsius: (degrees: number) => string;
  /** `more`: the sea is farther than that. */
  readonly sea: (km: number, more: boolean) => string;
  /** How much less volts and power a panel gives for each degree more; one that its datasheet does not say: `null`. */
  readonly heat: (volts: number | null, power: number | null) => string;
  readonly strings: (many: number, least: number, most: number) => string;
  readonly cable: Readonly<Record<BasisCable, string>>;
  /** No datasheet says what it has to carry. */
  readonly noSize: string;
  /** So many cables of one kind, and how long they are together; `lost`: those that no way was found for. */
  readonly cables: (cable: BasisCable, many: number, metres: number, lost: number) => string;
  /** What a cable of the grid's side carries, in a pipe and in the air that it lies in. */
  readonly carries: (pick: CablePick, amps: number, heatC: number) => string;
  readonly rods: (many: number, leastM: number, mostM: number) => string;
  readonly noRods: string;
  /** What a line of *Checks* is about, and what it says. */
  readonly checks: Readonly<Record<BasisCheck['kind'], string>>;
  readonly check: (check: BasisCheck) => { readonly says: string; readonly from: string };
  /** A frame by its name, with the rows on it and where its sizes are from; `code`: the market's own table of sizes. */
  readonly frame: (
    frame: EngineerListFrame,
    code: string | null,
  ) => { readonly says: string; readonly from: string };
  readonly notChecked: string;
  /** It is still on its way, or its read failed. */
  readonly notRead: string;
  readonly percent: (percent: number) => string;
  /** By the names of the losses, those of a later release too. */
  readonly losses: (
    lines: readonly { readonly name: string; readonly percent: number }[],
  ) => string;
  readonly starts: (starts: readonly EngineerStart[]) => string;
  readonly lossStarts: (losses: readonly YearLossName[]) => string;
  readonly noStarts: string;
  readonly notes: readonly string[];
}
