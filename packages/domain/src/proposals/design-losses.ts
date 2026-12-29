import type { Stored } from '../studio/roof-parts';
import type { YearLossName } from '../studio/year-loss';

/**
 * Where the sun's energy goes, from what a design's year starts at to what it gives: as the design was counted,
 * as a document holds it, and in the fewer lines a customer reads.
 */

export interface DesignLoss {
  readonly name: Stored<YearLossName>;
  /** Below 0 where a cold place adds to the year. */
  readonly kwh: number;
  /** Of what was left before it. */
  readonly percent: number;
}

interface LossList {
  /** Less each line, it is the year. */
  readonly startKwh: number;
  /** The years of weather behind it; `null` where the source does not say them. */
  readonly years: { readonly from: number; readonly to: number } | null;
  /** In the order they are taken off. */
  readonly lines: readonly DesignLoss[];
}

export interface DesignLosses extends LossList {
  /** It starts at the sun on the panels; else at what they give with no losses, where the source says only that. */
  readonly fromSun: boolean;
}

/** As a document holds them. */
export interface PrintedLosses extends LossList {
  /** How many panels the sun it starts at falls on; `null`: it starts at what they give with no losses. */
  readonly sunOnPanels: number | null;
}

/** The losses by the names a customer reads, in their order. */
const CUSTOMER_LOSSES = [
  'angle',
  'heat',
  'shade',
  'dust',
  'cables',
  'inverter',
  'limit',
  'other',
] as const;
export type CustomerLossName = (typeof CUSTOMER_LOSSES)[number];

const READ_AS: Readonly<Record<YearLossName, CustomerLossName>> = {
  angle: 'angle',
  heat_light: 'heat',
  shade: 'shade',
  string: 'shade',
  dust: 'dust',
  mismatch: 'other',
  first_year: 'other',
  dc_cable: 'cables',
  inverter: 'inverter',
  limit: 'limit',
  ac_cable: 'cables',
  downtime: 'other',
};

/** One of a later release is among the others. */
const readAs = (name: DesignLoss['name']): CustomerLossName =>
  Object.hasOwn(READ_AS, name) ? READ_AS[name as YearLossName] : 'other';

export interface CustomerLoss {
  readonly name: CustomerLossName;
  readonly kwh: number;
  /**
   * The percents of its losses, taken one after the other in the design's own order: not `kwh` over the line above,
   * where the losses of one name do not stand side by side.
   */
  readonly percent: number;
  /** What is left after it. */
  readonly leftKwh: number;
}

const PERCENT = 100;

/** The list as the design has it: each loss by itself, with what is left after it. */
export function lossesOneByOne<Loss extends { readonly kwh: number }>({
  startKwh,
  lines,
}: {
  readonly startKwh: number;
  readonly lines: readonly Loss[];
}): readonly (Loss & { readonly leftKwh: number })[] {
  let leftKwh = startKwh;
  return lines.map((line) => {
    leftKwh -= line.kwh;
    return { ...line, leftKwh };
  });
}

/** The list as a customer reads it: the losses of one name are one line, and one that takes nothing is none. */
export function customerLosses({
  startKwh,
  lines,
}: Pick<LossList, 'startKwh' | 'lines'>): readonly CustomerLoss[] {
  let leftKwh = startKwh;
  return CUSTOMER_LOSSES.flatMap((name) => {
    const own = lines.filter((line) => readAs(line.name) === name);
    const kwh = own.reduce((sum, line) => sum + line.kwh, 0);
    if (kwh === 0) return [];
    leftKwh -= kwh;
    const percent = own.reduce(
      (taken, line) => taken + line.percent - (taken * line.percent) / PERCENT,
      0,
    );
    return [{ name, kwh, percent, leftKwh }];
  });
}
