import type { EnergyMarketFacts } from '../format/energy-facts';
import { ENERGY_SET, type EnergyHand, type EnergySet } from './hand-energy';
import type { BareYear } from './panel-energy';
import { panelsIn } from './panel-rows';
import { kwOfPanels } from './panel-size';
import type { PanelFacts } from './panels';
import {
  leftAfter,
  meanSaid,
  planeOf,
  type Said,
  type SetLoss,
  type SheetFrom,
  type TakenLoss,
  type YearLoss,
  type YearLosses,
  type YearLossesAsk,
} from './year-loss';
import { cableLoss, inverterLoss, limitLoss } from './year-loss-wiring';

/**
 * Where the sun's energy goes in a year, one loss after the other, and what is left: the one place that turns
 * a place's year into a design's. Each loss is in percent of what is left before it.
 */

const PERCENT = 100;

/** The kWp of the panels: what the plane leaves of it, what the shade then leaves, and what the string takes of that. */
interface Counted {
  readonly byPlane: number;
  readonly byShade: number;
  readonly held: number;
}

/** A row whose sun is not worked out yet is passed by: its kWh are not said either. */
function countedOf({ rows, kinds, sunOf }: YearLossesAsk): Counted {
  const watts = new Map(kinds.map(({ id, spec }) => [id, spec.watt ?? 0]));
  let [byPlane, byShade, heldKw] = [0, 0, 0];
  for (const row of rows) {
    const each = kwOfPanels(1, watts.get(row.kind) ?? 0);
    const sun = sunOf(row.id);
    if (sun === undefined) continue;
    byPlane += each * panelsIn(row) * planeOf(sun);
    for (let cell = 0; cell < sun.worths.length; cell += 1) {
      byShade += each * (sun.worths[cell] ?? 0);
      heldKw += each * (sun.held[cell] ?? 0);
    }
  }
  return { byPlane, byShade, held: heldKw };
}

/** A fact of the panels of a design. */
function ofPanels(
  { rows, kinds }: Pick<YearLossesAsk, 'rows' | 'kinds'>,
  fact: 'firstYearFallPct' | 'yearlyFallPct',
  start: number,
) {
  const specs = new Map(kinds.map(({ id, spec }) => [id, spec]));
  const parts = rows.map((row): Said => {
    const spec = specs.get(row.kind);
    return { kw: kwOfPanels(panelsIn(row), spec?.watt ?? 0), percent: spec?.[fact] ?? null };
  });
  return meanSaid(parts, start);
}

/** A loss that a person may set, where none has: the datasheets', else the market's. */
export function lossUnset(
  ask: Pick<YearLossesAsk, 'rows' | 'kinds' | 'facts'>,
  name: EnergySet,
): SetLoss {
  const { percent } = ask.facts.start[name];
  return name === 'first_year'
    ? { name, ...ofPanels(ask, 'firstYearFallPct', percent) }
    : { name, percent, from: 'start' };
}

function setLoss(ask: YearLossesAsk, name: EnergySet): SetLoss {
  const typed = ask.hand?.losses?.[name];
  return typed === undefined ? lossUnset(ask, name) : { name, percent: typed, from: 'person' };
}

/** What the source of the sun says of its own: from the sun on the panels to what they give with no other loss. */
function sourceLosses({ kwhPerKwp, parts }: BareYear): readonly TakenLoss[] {
  if (parts === null) return [];
  const angled = parts.sunKwhM2 * leftAfter(parts.anglePercent);
  return [
    { name: 'angle', percent: parts.anglePercent, from: 'sun' },
    { name: 'heat_light', percent: PERCENT * (1 - kwhPerKwp / angled), from: 'sun' },
  ];
}

const leftOf = (lines: readonly YearLoss[]) =>
  lines.reduce((share, { percent }) => share * leftAfter(percent), 1);
const percentOf = (part: number, whole: number) => (whole <= 0 ? 0 : (PERCENT * part) / whole);

/** Every loss of a design's year. Before there is a panel they say what one would give. */
export function yearLossesOf(ask: YearLossesAsk): YearLosses {
  const counted = countedOf(ask);
  const { bare, feeds } = ask;
  const source = sourceLosses(bare);
  const shade: TakenLoss = {
    ...{ name: 'shade', from: 'shade' },
    percent: percentOf(counted.byPlane - counted.byShade, counted.byPlane),
  };
  const string: TakenLoss = {
    ...{ name: 'string', from: 'wiring' },
    percent: percentOf(counted.held, counted.byShade),
  };
  const toInverter = [
    ...(['dust', 'mismatch', 'first_year'] as const).map((name) => setLoss(ask, name)),
    cableLoss(ask, 'dc_cable'),
    inverterLoss(ask),
  ];
  const wired = feeds.length > 0;
  const after = [
    ...(wired ? [string] : []),
    ...toInverter,
    ...(wired ? [limitLoss(ask, leftOf(toInverter))] : []),
    cableLoss(ask, 'ac_cable'),
    setLoss(ask, 'downtime'),
  ];
  return {
    kwhPerKwp: bare.kwhPerKwp * leftOf(after),
    lines: [...source, shade, ...after],
    startKwh: counted.byPlane * (bare.parts?.sunKwhM2 ?? bare.kwhPerKwp),
  };
}

/**
 * What 1 kWp of a panel of this kind gives in the best sun of the place, added to a design with these
 * losses: its own datasheet says its first year, where no person said one for the design.
 */
export function kwhPerKwpOf(
  { kwhPerKwp, lines }: YearLosses,
  { firstYearFallPct }: Pick<PanelFacts, 'firstYearFallPct'>,
  { start }: Pick<EnergyMarketFacts, 'start'>,
): number {
  const now = lines.find(({ name }) => name === 'first_year');
  if (now === undefined || now.from === 'person') return kwhPerKwp;
  return (
    (kwhPerKwp / leftAfter(now.percent)) * leftAfter(firstYearFallPct ?? start.first_year.percent)
  );
}

/** How much less the panels give each year than in the year before. */
export interface YearlyFall {
  readonly percent: number;
  readonly from: SheetFrom;
}

/** Two decimals, as fine as a proposal keeps it, so both count the later years by one number. */
export function yearlyFallOf(ask: Pick<YearLossesAsk, 'rows' | 'kinds' | 'facts'>): YearlyFall {
  const { percent, from } = ofPanels(ask, 'yearlyFallPct', ask.facts.yearlyFall.percent);
  return { percent: Math.round(percent * 100) / 100, from };
}

/** A person's losses with one more set, or given back to its start (`null`); nothing left: `undefined`. */
export function withLossSet(
  hand: EnergyHand | undefined,
  name: EnergySet,
  percent: number | null,
): EnergyHand | undefined {
  const { [name]: _was, ...others } = hand?.losses ?? {};
  // Set again it keeps its place, so the same value given again is the same design.
  const losses = percent === null ? others : { ...hand?.losses, [name]: percent };
  const { losses: _losses, ...rest } = hand ?? {};
  if (Object.keys(losses).length > 0) return { ...rest, losses };
  return Object.keys(rest).length > 0 ? rest : undefined;
}

export const isEnergySet = (name: string): name is EnergySet =>
  (ENERGY_SET as readonly string[]).includes(name);
