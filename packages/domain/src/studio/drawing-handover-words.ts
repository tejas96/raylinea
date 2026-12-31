import type { ShutdownAt } from './drawing-safety-words';
import type { DrawingStage } from './site-changes';
import type { SiteTestKind, SiteTestOf } from './site-tests';

/** What the papers after the build say beside what the drawings say. */

/** The parts of these papers, each a table under its own title. */
export type HandoverPart =
  | 'plant'
  | 'contact'
  | 'off'
  | 'on'
  | 'clean'
  | 'yearly'
  | 'call'
  | 'pits'
  | 'places'
  | 'strings'
  | 'inverters'
  | 'meters'
  | 'days'
  | 'panelNumbers'
  | 'inverterNumbers'
  | 'hands';

/** The parts that a crew tests, in the order that their tables stand. */
export const TESTED = [
  'pits',
  'places',
  'strings',
  'inverters',
] as const satisfies readonly HandoverPart[];
export type Tested = (typeof TESTED)[number];

/** What to do, in one line each. */
export type HandoverStep =
  | 'dark'
  | 'starts'
  | 'starts_grid'
  | 'dusty'
  | 'cool'
  | 'soft'
  | 'never_stand'
  | 'keep_dry'
  | 'broken'
  | 'walkway'
  | 'steep';

/** When to call the installer. */
export const CALL_WHEN = ['fault', 'less', 'damage', 'smell', 'storm', 'roof_work'] as const;
export type CallWhen = (typeof CALL_WHEN)[number];

/** What is looked at once a year. */
export type YearlyCheck =
  | 'panels'
  | 'steel'
  | 'blocks'
  | 'cables'
  | 'inverter'
  | 'rods'
  | 'rails'
  | 'battery';

/** The boxes of a wiring that are opened to look inside. */
export type BoxLooked = Extract<ShutdownAt, 'dc_box' | 'combiner' | 'main_board' | 'board'>;

export interface HandoverWords {
  readonly part: Readonly<Record<HandoverPart, string>>;
  readonly step: Readonly<Record<HandoverStep, string>>;
  readonly yearly: Readonly<Record<YearlyCheck, readonly [what: string, look: string]>>;
  readonly boxes: (boxes: readonly BoxLooked[]) => readonly [what: string, look: string];
  readonly earth: (pits: number, mostOhm: number) => readonly [what: string, look: string];
  readonly energy: (kwh: number) => readonly [what: string, look: string];
  readonly call: Readonly<Record<CallWhen, string>>;
  readonly contact: Readonly<Record<'installer' | 'address' | 'phone', string>>;
  /** How the tests of a part of the plant are done. */
  readonly how: Readonly<Record<Tested, string>>;
  /** The head of a column of tests, with what it is in. */
  readonly test: Readonly<Record<SiteTestKind, string>>;
  /** An inverter has the name that the drawings give it. */
  readonly testOf: (on: Exclude<SiteTestOf, { readonly of: 'inverter' }>) => string;
  /** What the design lets a value be; the unit stands in the head of its column. */
  readonly limit: (least: number | null, most: number | null) => string;
  readonly meters: readonly string[];
  readonly drawings: string;
  readonly version: (stage: DrawingStage, version: number) => string;
  readonly days: readonly string[];
  readonly labels: string;
  /** Past the most that have a box each. */
  readonly listBehind: (many: number) => string;
  /** One small inverter of an AC line. */
  readonly unitOf: (line: number, nth: number) => string;
  /** The heads over who signs. */
  readonly sign: readonly [who: string, name: string, sign: string, day: string];
  readonly testedBy: readonly string[];
  readonly handedBy: readonly string[];
  /** `year`: no source knows what the plant makes; `year_unread`: that could not be read. */
  readonly lacks: Readonly<
    Record<'wiring' | 'steel' | 'not_built' | 'year' | 'year_unread', string>
  >;
  readonly notes: Readonly<Record<'manual' | 'tests' | 'completion', readonly string[]>>;
}
