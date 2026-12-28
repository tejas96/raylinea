import type { TranslatedText } from '@raylinea/contracts';
import type { EnergyShown, SetLoss, SheetFrom, WiredLoss, YearLossName } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';

type T = Translator['t'];

/** The list of a year's losses: its name, and its first and last line. */
export const YEAR_LIST = {
  goes: /*i18n*/ { id: 'Where the sun’s energy goes, in kWh' },
  sun: /*i18n*/ { id: '{count, plural, one {Sun on # panel} other {Sun on # panels}}' },
  bare: /*i18n*/ { id: 'With no losses' },
  get: /*i18n*/ { id: 'You get' },
} as const;

/**
 * The energy window of the Result step: what a design gives in a year, month by month, where the sun's energy
 * goes, and what stands behind the number. The trade's own names stand beside the plain ones: LID, CUF, P90.
 */
const ENERGY = {
  title: /*i18n*/ { id: 'Energy in a year' },
  open: /*i18n*/ { id: '{figure}. See where it comes from' },
  first: /*i18n*/ { id: 'kWh in the first year' },
  eachKw: /*i18n*/ { id: '{figure} kWh for each kW' },
  size: /*i18n*/ { id: '{size}, {panels}' },
  inverter: /*i18n*/ { id: 'Inverter {size}' },
  months: /*i18n*/ { id: 'Each month, in kWh' },
  bareWhy: /*i18n*/ {
    id: 'How much sun falls on the panels is not known here. The list starts at what they give with no losses.',
  },
  guessed: /*i18n*/ {
    id: 'This is an estimate for the district: the exact sun at this place is not known yet.',
  },
  limitUnknown: /*i18n*/ {
    id: 'An inverter does not say its kW, so the energy above its limit is not counted.',
  },
  back: /*i18n*/ { id: 'Back to {value}' },
  every: /*i18n*/ { id: 'Use my losses for all new designs' },
  everyFailed: /*i18n*/ { id: 'We could not save this for new designs' },
  everyUnread: /*i18n*/ { id: 'We could not read what new designs start with' },
  others: /*i18n*/ { id: 'New designs start with other losses now' },
  same: /*i18n*/ { id: 'The same number stands in the Panels step and in the proposal' },
  report: /*i18n*/ { id: 'Energy report' },
  noShadePage: /*i18n*/ { id: 'The page about sun and shade is not in this paper' },
  shadePageFailed: /*i18n*/ {
    id: 'We could not make the pictures of the shade. The page about sun and shade is not in this paper',
  },
} as const;

const FIGURES = {
  sun: /*i18n*/ { id: 'kWh of sun on each m²' },
  sunWhy: /*i18n*/ { id: 'in a year, on the panels' },
  sunYears: /*i18n*/ { id: 'in a year, on the panels. Weather of {from} to {to}' },
  ratio: /*i18n*/ { id: 'performance ratio' },
  ratioWhy: /*i18n*/ { id: 'what is left after all losses' },
  ninety: /*i18n*/ { id: 'in 9 of 10 years, or more' },
  ninetyWhy: /*i18n*/ { id: 'P90, by the weather only. The middle year, P50, is {figure}' },
  load: /*i18n*/ { id: 'load factor (CUF)' },
  loadWhy: /*i18n*/ { id: 'against full power of the panels all year' },
  last: /*i18n*/ { id: 'kWh in year {year}' },
  lastWhy: /*i18n*/ { id: '{percent} less each year after the first' },
  lastPartly: /*i18n*/ {
    id: '{percent} less each year after the first. A usual value where the datasheet does not say it',
  },
  lastUsual: /*i18n*/ { id: '{percent} less each year after the first. A usual value' },
} as const;

export const YEAR_LOSS: Readonly<Record<YearLossName, MessageRef>> = {
  angle: /*i18n*/ { id: 'Angle and reflection' },
  heat_light: /*i18n*/ { id: 'Heat and low light' },
  shade: /*i18n*/ { id: 'Shade' },
  string: /*i18n*/ { id: 'String held back by shade' },
  dust: /*i18n*/ { id: 'Dust' },
  mismatch: /*i18n*/ { id: 'Mismatch' },
  first_year: /*i18n*/ { id: 'First-year fall (LID)' },
  dc_cable: /*i18n*/ { id: 'DC cable' },
  inverter: /*i18n*/ { id: 'Inverter' },
  limit: /*i18n*/ { id: 'Above the inverter’s limit' },
  ac_cable: /*i18n*/ { id: 'AC cable' },
  downtime: /*i18n*/ { id: 'Downtime' },
};

/** Losses of the wiring that are usual values, by which they are. */
const USUAL: Readonly<Record<'all' | 'cables' | WiredLoss, MessageRef>> = {
  all: /*i18n*/ {
    id: 'Usual values for the cables and the inverter: the design does not say them.',
  },
  cables: /*i18n*/ { id: 'Usual values for the cables: the design does not say them.' },
  dc_cable: /*i18n*/ { id: 'A usual value for the DC cable: the design does not say it.' },
  ac_cable: /*i18n*/ { id: 'A usual value for the AC cable: the design does not say it.' },
  inverter: /*i18n*/ { id: 'A usual value for the inverter: a datasheet does not say it.' },
};

function usualOf(t: T, usual: readonly WiredLoss[]) {
  const [first] = usual;
  if (first === undefined) return null;
  if (usual.length === 1) return t(USUAL[first]);
  return t(usual.includes('inverter') ? USUAL.all : USUAL.cables);
}

/** Who says a loss that a person may change. */
const FROM: Readonly<Record<SetLoss['from'], MessageRef>> = {
  datasheet: /*i18n*/ { id: 'From the panel’s datasheet' },
  partly: /*i18n*/ { id: 'From the datasheets that say it, a usual value for the others' },
  person: /*i18n*/ { id: 'Set by hand' },
  start: /*i18n*/ { id: 'Usual value' },
};

const FALL: Readonly<Record<SheetFrom, MessageRef>> = {
  datasheet: FIGURES.lastWhy,
  partly: FIGURES.lastPartly,
  start: FIGURES.lastUsual,
};

/** What stands behind a year's number, as the screen and the paper have it. */
export interface EnergyBehind extends Pick<EnergyShown, 'kwh' | 'loadPercent' | 'sun'> {
  readonly last: {
    readonly year: number;
    readonly kwh: number;
    readonly fallPercent: number;
    readonly from: SheetFrom;
  } | null;
}

/** How a figure is printed in the reader's market. */
export interface EnergySay {
  readonly number: (value: number) => string;
  readonly percent: (value: number, digits: number) => string;
}

/** One figure: its value large, its name, and how it is meant. */
export interface EnergyNumber {
  readonly value: string;
  readonly name: TranslatedText;
  readonly why: TranslatedText;
}

function sunNumbers(
  t: T,
  { sun, kwh }: EnergyBehind,
  { number, percent }: EnergySay,
): readonly EnergyNumber[] {
  if (sun === null) return [];
  const { kwhM2, performancePercent, ninetyKwh, years } = sun;
  const weather =
    years === null
      ? t(FIGURES.sunWhy)
      : t(FIGURES.sunYears, { from: String(years.from), to: String(years.to) });
  return [
    { value: number(kwhM2), name: t(FIGURES.sun), why: weather },
    { value: percent(performancePercent, 0), name: t(FIGURES.ratio), why: t(FIGURES.ratioWhy) },
    ...(ninetyKwh === null
      ? []
      : [
          {
            value: number(ninetyKwh),
            name: t(FIGURES.ninety),
            why: t(FIGURES.ninetyWhy, { figure: number(kwh) }),
          },
        ]),
  ];
}

function numbersOf(t: T, behind: EnergyBehind, say: EnergySay): readonly EnergyNumber[] {
  const { loadPercent, last } = behind;
  return [
    ...sunNumbers(t, behind, say),
    { value: say.percent(loadPercent, 1), name: t(FIGURES.load), why: t(FIGURES.loadWhy) },
    ...(last === null
      ? []
      : [
          {
            value: say.number(last.kwh),
            name: t(FIGURES.last, { year: String(last.year) }),
            why: t(FALL[last.from], { percent: say.percent(last.fallPercent, 2) }),
          },
        ]),
  ];
}

/** The energy window's words, a group of the studio canvas's. */
export function studioEnergyWords(t: T) {
  return {
    title: t(ENERGY.title),
    /** The year's figure on the first screen, which opens the window. */
    open: (figure: string) => t(ENERGY.open, { figure }),
    first: t(ENERGY.first),
    eachKw: (figure: string) => t(ENERGY.eachKw, { figure }),
    size: (size: string, panels: string) => t(ENERGY.size, { size, panels }),
    inverter: (size: string) => t(ENERGY.inverter, { size }),
    months: t(ENERGY.months),
    goes: t(YEAR_LIST.goes),
    sun: (count: number) => t(YEAR_LIST.sun, { count }),
    bare: t(YEAR_LIST.bare),
    bareWhy: t(ENERGY.bareWhy),
    get: t(YEAR_LIST.get),
    guessed: t(ENERGY.guessed),
    limitUnknown: t(ENERGY.limitUnknown),
    /** `null`: the design says all of them. */
    usual: (usual: readonly WiredLoss[]) => usualOf(t, usual),
    back: (value: string) => t(ENERGY.back, { value }),
    every: t(ENERGY.every),
    everyFailed: t(ENERGY.everyFailed),
    everyUnread: t(ENERGY.everyUnread),
    others: t(ENERGY.others),
    same: t(ENERGY.same),
    /** The year on paper, and what its paper has not. */
    report: t(ENERGY.report),
    noShadePage: t(ENERGY.noShadePage),
    shadePageFailed: t(ENERGY.shadePageFailed),
    loss: (name: YearLossName) => t(YEAR_LOSS[name]),
    from: (from: SetLoss['from']) => t(FROM[from]),
    numbers: (behind: EnergyBehind, say: EnergySay) => numbersOf(t, behind, say),
  };
}
