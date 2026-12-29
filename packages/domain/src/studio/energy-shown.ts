import { madeInYear, WIRED_LOSSES, type WiredLoss } from '../format/energy-facts';
import type { EnergySet } from './hand-energy';
import type { BareYear } from './panel-energy';
import { kwhPartStep, kwhShown } from './panel-size';
import { sharedOut } from './panels-year';
import type { YearLoss, YearLosses } from './year-loss';
import { isEnergySet } from './year-losses';

/**
 * A design's year as the energy window shows it: from the sun on the panels to what they give, in round kWh
 * that add up.
 */

export type LossShown = YearLoss & {
  /** Below 0 where a cold place adds to the year. */
  readonly kwh: number;
  /** What is left after it. */
  readonly leftKwh: number;
  /** Its name as one that a person may set; `null`: the design or the source tells it. */
  readonly set: EnergySet | null;
};

export interface EnergyShown {
  /** The year as every step shows it: the middle one of many (P50). Half of the years give more, half less. */
  readonly kwh: number;
  readonly startKwh: number;
  /** One that takes nothing off, and that no person can change, is left out. */
  readonly lines: readonly LossShown[];
  /** Losses of the wiring that are usual values, all or in part: the wiring, or a datasheet, does not say them. */
  readonly usual: readonly WiredLoss[];
  /** The year comes from the market's own table for the district, not from the energy source of record. */
  readonly guessed: boolean;
  /** An inverter does not say its power: nothing is counted above its limit. */
  readonly limitUnknown: boolean;
  readonly kwhPerKw: number;
  /** The hours of the year that full power would take, in percent of all its hours (CUF), on the panels' kW. */
  readonly loadPercent: number;
  /** What the source says of the sun, where the list starts; `null`: it told only what the panels give with no losses. */
  readonly sun: {
    readonly kwhM2: number;
    /** What is left of the sun after all losses, in percent (PR). */
    readonly performancePercent: number;
    /** Nine of ten years give this much or more, by the weather alone (P90); `null`: the spread of its years is not known. */
    readonly ninetyKwh: number | null;
    readonly years: NonNullable<BareYear['parts']>['years'];
  } | null;
}

export interface EnergyAsk {
  readonly losses: YearLosses;
  readonly bare: BareYear;
  readonly kw: number;
  /** The year as every step shows it (`kwhShown`). */
  readonly kwh: number;
}

/** Nine of ten years stay above the middle one less this many standard deviations, for a normal spread. */
const NINETY = 1.282;
const PERCENT = 100;
const HOURS = 8_760;

export const isWiredLoss = (name: string): name is WiredLoss =>
  (WIRED_LOSSES as readonly string[]).includes(name);

export function energyShownOf({ losses, bare, kw, kwh }: EnergyAsk): EnergyShown {
  let left = losses.startKwh;
  const weights = losses.lines.map(({ percent }) => {
    const lost = (left * percent) / PERCENT;
    left -= lost;
    return lost;
  });
  // The sun is the same whatever a design loses, so the start never moves: the lines share what the round year
  // stands over or under the exact one.
  const step = kwhPartStep(kwh);
  const steps = Math.round(kwh / step);
  const counted = Math.max(steps, Math.round(losses.startKwh / step));
  const shared = sharedOut(counted - steps, weights);
  // Where nothing is lost, no line can hold what the rounding leaves: the start is the year itself.
  const start = shared === null ? steps : counted;
  let after = start;
  const { parts } = bare;
  return {
    ...{ kwh, startKwh: start * step },
    lines: losses.lines
      .map((line, at): LossShown => {
        const lost = shared?.[at] ?? 0;
        after -= lost;
        const set = isEnergySet(line.name) ? line.name : null;
        return { ...line, kwh: lost * step, leftKwh: after * step, set };
      })
      .filter(({ kwh: lost, set }) => lost !== 0 || set !== null),
    usual: losses.lines.flatMap(({ name, from }) =>
      isWiredLoss(name) && (from === 'start' || from === 'partly') ? [name] : [],
    ),
    guessed: bare.basis === 'built_in',
    limitUnknown: losses.lines.some(({ from }) => from === 'unknown'),
    // What follows is worked out from the exact year: a round one would tell a small design's wrong.
    kwhPerKw: Math.round(left / kw),
    loadPercent: (PERCENT * left) / (kw * HOURS),
    sun: parts && {
      kwhM2: Math.round(losses.startKwh / kw),
      performancePercent: losses.lines.reduce(
        (rest, { percent }) => rest * (1 - percent / PERCENT),
        PERCENT,
      ),
      ninetyKwh:
        parts.spreadKwh === null
          ? null
          : kwhShown(left * (1 - (NINETY * parts.spreadKwh) / bare.kwhPerKwp)),
      years: parts.years,
    },
  };
}

const LINES_MOST = 4;
/** The steps between the lines of a chart, for each power of ten. */
const LINE_STEPS = [0.2, 0.5, 1, 2, 5] as const;

/** The round numbers that a chart of the months draws its lines at, from 0 to under the best month. */
export function monthLinesOf(months: readonly number[]): readonly number[] {
  const most = Math.max(1, ...months);
  const tens = 10 ** Math.floor(Math.log10(most));
  const step = tens * (LINE_STEPS.find((each) => most / (each * tens) <= LINES_MOST) ?? 1);
  return Array.from({ length: Math.floor(most / step) + 1 }, (_, at) => at * step);
}

/** What a design gives in a later year, each year `fallPercent` less than the one before. */
export const kwhInYear = (kwh: number, fallPercent: number, year: number): number =>
  kwhShown(kwh * madeInYear(fallPercent, year));

/** The ends of the slider of each loss a person may set; a value past them is typed. */
export const LOSS_SLIDE: Readonly<
  Record<EnergySet, { readonly most: number; readonly step: number }>
> = {
  dust: { most: 15, step: 0.5 },
  mismatch: { most: 5, step: 0.1 },
  first_year: { most: 5, step: 0.1 },
  downtime: { most: 10, step: 0.5 },
};
