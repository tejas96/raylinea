import type { LimitStep, WiredLoss } from '../format/energy-facts';
import type { YearFeed } from './wiring-year';
import { meanSaid, planeOf, type Said, type TakenLoss, type YearLossesAsk } from './year-loss';

/** What a year loses in the inverters, above their limit and in the cables. */

const PERCENT = 100;

/** What the inverters keep for themselves, by the panels on each. */
export function inverterLoss({ feeds, facts }: YearLossesAsk): TakenLoss {
  const parts = feeds.map(
    ({ panelKw, efficiencyPercent }): Said => ({
      kw: panelKw,
      percent: efficiencyPercent === null ? null : PERCENT - efficiencyPercent,
    }),
  );
  return { name: 'inverter', ...meanSaid(parts, facts.unwired.inverter.percent) };
}

/** Between two steps in a straight line; under the smallest inverter of the list the line goes on. */
function lostAbove(steps: readonly LimitStep[], kwEach: number): number {
  const high = Math.max(
    1,
    steps.findIndex((step) => step.kwEach >= kwEach),
  );
  const [from, to] = [steps[high - 1], steps[high]];
  if (from === undefined || to === undefined) return 0;
  if (kwEach >= (steps.at(-1)?.kwEach ?? 0)) return steps.at(-1)?.percent ?? 0;
  const on = (kwEach - from.kwEach) / (to.kwEach - from.kwEach);
  return Math.min(PERCENT, Math.max(0, from.percent + (to.percent - from.percent) * on));
}

/**
 * What the panels could give above the most their inverter gives. `before`: what is left of a panel's power
 * at the inverter. A sunnier plane reaches the limit sooner, by the root of its year.
 */
export function limitLoss({ feeds, facts, bare, sunOf }: YearLossesAsk, before: number): TakenLoss {
  const { steps, kwhPerKwp } = facts.limit;
  let [kw, lost] = [0, 0];
  for (const { panels, panelKw, acKw } of feeds) {
    kw += panelKw;
    if (acKw === null) continue;
    const year = bare.kwhPerKwp * planeOfFeed(panels, sunOf);
    if (year <= 0) continue;
    const kwEach = (acKw / (panelKw * before)) * Math.sqrt(kwhPerKwp / year);
    lost += panelKw * lostAbove(steps, kwEach);
  }
  const from = feeds.some(({ acKw }) => acKw === null) ? 'unknown' : 'wiring';
  return { name: 'limit', percent: kw === 0 ? 0 : lost / kw, from };
}

/** What the planes of an inverter's panels leave of the best one's year. */
function planeOfFeed(panels: YearFeed['panels'], sunOf: YearLossesAsk['sunOf']): number {
  const byRow = new Map<string, Set<number>>();
  for (const { row, cell } of panels) {
    const cells = byRow.get(row);
    if (cells === undefined) byRow.set(row, new Set([cell]));
    else cells.add(cell);
  }
  let [count, sum] = [0, 0];
  for (const [row, cells] of byRow) {
    const sun = sunOf(row);
    if (sun === undefined) continue;
    count += cells.size;
    sum += cells.size * planeOf(sun, (cell) => cells.has(cell));
  }
  return count === 0 ? 0 : sum / count;
}

/** A cable's loss over a year, from the one at full power: the design's own, or a usual one where it is not known. */
export function cableLoss(
  { cables, facts }: YearLossesAsk,
  name: Exclude<WiredLoss, 'inverter'>,
): TakenLoss {
  const own = (name === 'dc_cable' ? cables?.dcFullPercent : cables?.acFullPercent) ?? null;
  const full = own ?? facts.unwired[name].percent;
  return {
    ...{ name, from: own === null ? 'start' : 'wiring' },
    percent: (full * facts.cableYear.percent) / PERCENT,
  };
}
