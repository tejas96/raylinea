import type { StudioDocument } from './document';
import { panelsIn } from './panel-rows';
import {
  type PanelFacts,
  PROGRAM_NUMBER_MAX,
  PROGRAM_NUMBERS_MAX,
  type ProgramNumberTyped,
} from './panels';
import { PANEL_NUMBER_ENDS, panelNumberMeant } from './panels-picker';
import { endsOnBox, type InverterFacts } from './wiring';

/**
 * What PVsyst wants to know of a panel and of an inverter. A datasheet in the design has most of it; a person types the
 * rest once from the maker's paper, and the design keeps it beside its panels. It changes nothing that is built, so the
 * drawings and their signs stay as they are.
 */

const PANEL = [
  'watt',
  'lengthMm',
  'widthMm',
  'vocV',
  'vmpV',
  'iscA',
  'impA',
  'tempCoeffVocPct',
  'tempCoeffPmaxPct',
  /** Cells in series, and how much its short-circuit amps rise with each degree: no catalog has them. */
  'cells',
  'tempCoeffIscPct',
] as const;
const INVERTER = [
  'acKw',
  'maxDcV',
  'mpptMaxV',
  'mpptMinV',
  'efficiencyPct',
  'europeanPct',
] as const;

type PanelAsked = (typeof PANEL)[number];
type InverterAsked = (typeof INVERTER)[number];
export type ProgramNumber = PanelAsked | InverterAsked;

interface Ends {
  readonly min: number;
  readonly max: number;
  readonly decimals: number;
}

/** A number that no datasheet of the design has. `value`: `null` until a person types one that fits. */
export interface ProgramAsked extends Ends {
  readonly fact: ProgramNumber;
  readonly value: number | null;
}

interface Named {
  readonly brand: string;
  readonly model: string;
}

/** A model of the design with its datasheet, by its first id there. */
type Model = Named & { readonly id: string } & (
    | { readonly of: 'panel'; readonly spec: PanelFacts }
    | { readonly of: 'inverter'; readonly spec: InverterFacts }
  );

/** A model as PVsyst wants it. */
export type ProgramSheet = Model & {
  /** Every id that the model has in the design. */
  readonly ids: readonly string[];
  /** Every number that is known, from the datasheet or typed. */
  readonly numbers: Known;
  readonly asks: readonly ProgramAsked[];
};

type Whole<Of extends Model['of'], Fact extends ProgramNumber> = Extract<
  ProgramSheet,
  { readonly of: Of }
> & { readonly numbers: Readonly<Record<Fact, number>> };
export type PanelSheet = Whole<'panel', PanelAsked>;
export type InverterSheet = Whole<'inverter', InverterAsked>;

/** No number of it is missing. */
export const isWhole = (sheet: ProgramSheet): sheet is PanelSheet | InverterSheet =>
  sheet.asks.every(({ value }) => value !== null);

type Known = Readonly<Partial<Record<ProgramNumber, number>>>;

const VOLTS_MAX = 5_000;
const EFFICIENCY: Ends = { min: 50, max: 99.9, decimals: 2 };

/** What a person may type for a number, whatever the others are. */
const ENDS: Readonly<Record<ProgramNumber, Ends>> = {
  ...PANEL_NUMBER_ENDS,
  cells: { min: 1, max: 800, decimals: 0 },
  tempCoeffIscPct: { min: -0.2, max: 0.2, decimals: 3 },
  acKw: { min: 0.1, max: PROGRAM_NUMBER_MAX, decimals: 2 },
  maxDcV: { min: 10, max: VOLTS_MAX, decimals: 0 },
  mpptMaxV: { min: 10, max: VOLTS_MAX, decimals: 0 },
  mpptMinV: { min: 1, max: VOLTS_MAX, decimals: 0 },
  efficiencyPct: EFFICIENCY,
  europeanPct: EFFICIENCY,
};

/** What one cell gives with no load: a count that says less or more is of half cells, or a slip. */
const CELL_V = { min: 0.45, max: 1 };
/** The European efficiency loses at most so many times what the best one does: no inverter is built worse. */
const EUROPEAN_LOSES = 2.5;

/** `low` is never more than `times` the high one and `plus`. */
interface Under {
  readonly low: ProgramNumber;
  readonly high: ProgramNumber;
  readonly times?: number;
  readonly plus?: number;
}
const UNDER: readonly Under[] = [
  { low: 'vmpV', high: 'vocV' },
  { low: 'impA', high: 'iscA' },
  { low: 'vocV', high: 'cells', times: CELL_V.max },
  { low: 'vmpV', high: 'cells', times: CELL_V.max },
  { low: 'cells', high: 'vocV', times: 1 / CELL_V.min },
  { low: 'mpptMinV', high: 'mpptMaxV' },
  { low: 'mpptMinV', high: 'maxDcV' },
  { low: 'mpptMaxV', high: 'maxDcV' },
  { low: 'europeanPct', high: 'efficiencyPct' },
  {
    ...{ low: 'efficiencyPct', high: 'europeanPct' },
    ...{ times: 1 / EUROPEAN_LOSES, plus: 100 - 100 / EUROPEAN_LOSES },
  },
];

/** Less than the last place of any number: a sum of fractions misses by this much. */
const NOTHING = 1e-6;

/** What a person may type for a number beside those that are known: each bounds the others, so none of them is lost. */
function endsOf(fact: ProgramNumber, known: Known): Ends {
  const { decimals, ...ends } = ENDS[fact];
  const least = UNDER.flatMap(({ low, high, times = 1, plus = 0 }) => {
    const value = known[low];
    return high !== fact || value === undefined ? [] : [(value - plus) / times];
  });
  const most = UNDER.flatMap(({ low, high, times = 1, plus = 0 }) => {
    const value = known[high];
    return low !== fact || value === undefined ? [] : [value * times + plus];
  });
  const place = 10 ** decimals;
  return {
    min: Math.ceil(Math.max(ends.min, ...least) * place - NOTHING) / place,
    max: Math.floor(Math.min(ends.max, ...most) * place + NOTHING) / place,
    decimals,
  };
}

type OnSheet = Readonly<Partial<Record<ProgramNumber, number | null | undefined>>>;

const sameName = (a: Named, b: Named): boolean => a.brand === b.brand && a.model === b.model;

/** Those of `says` that fit what is known before them, beside it. */
function fitting(facts: readonly ProgramNumber[], says: OnSheet, known: Known): Known {
  const all: Partial<Record<ProgramNumber, number>> = { ...known };
  for (const fact of facts) {
    const value = says[fact];
    if (value == null || all[fact] !== undefined) continue;
    const { min, max } = endsOf(fact, all);
    if (value >= min - NOTHING && value <= max + NOTHING) all[fact] = value;
  }
  return all;
}

/** What a datasheet says is taken where it can be true; the rest is asked for, as what it does not say. */
function sheetOf(
  model: Model,
  ids: readonly string[],
  typed: readonly ProgramNumberTyped[],
): ProgramSheet {
  const facts = model.of === 'panel' ? PANEL : INVERTER;
  const own = fitting(
    facts,
    model.of === 'panel' ? panelSays(model.spec) : inverterSays(model.spec),
    {},
  );
  const said: OnSheet = Object.fromEntries(
    typed.filter((each) => sameName(each, model)).map(({ fact, value }) => [fact, value]),
  );
  const numbers = fitting(facts, said, own);
  const asks = facts
    .filter((fact) => own[fact] === undefined)
    .map((fact): ProgramAsked => {
      const { [fact]: value = null, ...others } = numbers;
      return { ...endsOf(fact, others), fact, value };
    });
  return { ...model, ids, numbers, asks };
}

const panelSays = (spec: PanelFacts): OnSheet => ({
  ...{ watt: spec.watt, lengthMm: spec.lengthMm, widthMm: spec.widthMm },
  ...{ vocV: spec.vocV, vmpV: spec.vmpV, iscA: spec.iscA, impA: spec.impA },
  ...{ tempCoeffVocPct: spec.tempCoeffVocPct, tempCoeffPmaxPct: spec.tempCoeffPmaxPct },
});

const W_PER_KW = 1000;

const inverterSays = (spec: InverterFacts): OnSheet =>
  spec.kind === 'inverter'
    ? {
        ...{ acKw: spec.acKw, maxDcV: spec.maxDcV, efficiencyPct: spec.efficiencyPct },
        ...{ mpptMinV: spec.mppt?.minV, mpptMaxV: spec.mppt?.maxV },
      }
    : {
        acKw: spec.ratedAcW == null ? null : spec.ratedAcW / W_PER_KW,
        ...{ maxDcV: spec.maxDcV, mpptMinV: spec.minV, mpptMaxV: spec.maxV },
      };

/** The panel models that lie on the roofs. */
function kindsLaid({ panels }: Pick<StudioDocument, 'panels'>) {
  const laid = new Set(
    (panels?.rows ?? []).filter((row) => panelsIn(row) > 0).map(({ kind }) => kind),
  );
  return (panels?.kinds ?? []).filter(({ id }) => laid.has(id));
}

/** The inverter models that something of the design is wired to. */
function modelsWired({ wiring }: Pick<StudioDocument, 'wiring'>) {
  const used = new Set([
    ...(wiring?.boxes ?? []).map(({ model }) => model),
    ...(wiring?.strings ?? []).flatMap(({ to }) => (endsOnBox(to) ? [] : [to.line])),
  ]);
  return (wiring?.models ?? []).filter(({ id }) => used.has(id));
}

/** Each model of the design, with what PVsyst wants of it: the panels first. Two that are the same in all are one. */
export function programSheetsOf(
  document: Pick<StudioDocument, 'panels' | 'wiring'>,
): readonly ProgramSheet[] {
  const typed = document.panels?.programNumbers ?? [];
  const models = [
    ...kindsLaid(document).map(
      ({ id, brand, model, spec }): Model => ({ of: 'panel', id, brand, model, spec }),
    ),
    ...modelsWired(document).map(
      ({ id, brand, model, spec }): Model => ({ of: 'inverter', id, brand, model, spec }),
    ),
  ];
  const same = (a: Model, b: Model) =>
    a.of === b.of && sameName(a, b) && JSON.stringify(a.spec) === JSON.stringify(b.spec);
  return models
    .filter((model, i) => models.findIndex((each) => same(each, model)) === i)
    .map((model) =>
      sheetOf(
        model,
        models.filter((each) => same(each, model)).map(({ id }) => id),
        typed,
      ),
    );
}

/** How many numbers a person has still to type. */
export const numbersMissing = (sheets: readonly Pick<ProgramSheet, 'asks'>[]): number =>
  sheets.flatMap(({ asks }) => asks.filter(({ value }) => value === null)).length;

/** The design with a number of a model as a person typed it; `null` takes it away. */
export function programNumberSet(
  document: StudioDocument,
  model: Named,
  fact: ProgramNumber,
  value: number | null,
): StudioDocument {
  if (document.panels === undefined) return document;
  const { programNumbers = [], ...panels } = document.panels;
  const others = programNumbers.filter((each) => each.fact !== fact || !sameName(each, model));
  const { brand, model: name } = model;
  const kept =
    value === null
      ? others
      : [...others, { brand, model: name, fact, value }].slice(-PROGRAM_NUMBERS_MAX);
  return {
    ...document,
    panels: kept.length === 0 ? panels : { ...panels, programNumbers: kept },
  };
}

/** A design with the numbers that are typed in another one of it. */
export function programNumbersFrom(
  document: StudioDocument,
  { panels: from }: Pick<StudioDocument, 'panels'>,
): StudioDocument {
  if (document.panels === undefined) return document;
  const { programNumbers: _, ...panels } = document.panels;
  const typed = from?.programNumbers;
  return {
    ...document,
    panels: typed === undefined ? panels : { ...panels, programNumbers: typed },
  };
}

/** What a person means who types a number: a datasheet may write a fall with no minus sign. */
export const programNumberMeant = (fact: ProgramNumber, typed: number): number =>
  fact === 'tempCoeffVocPct' || fact === 'tempCoeffPmaxPct' ? panelNumberMeant(fact, typed) : typed;
