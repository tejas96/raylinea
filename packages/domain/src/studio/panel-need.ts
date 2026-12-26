import { MONTHS_PER_YEAR } from '../format/month';
import type { LoadRaiseRule } from '../format/panel-facts';
import { panelsReaching, panelsWithin } from './panel-size';

/**
 * How many panels an offer opens with: what the customer's bill needs, else their load,
 * else the size the incentive stops growing at, else the whole roof. A person moves it from there.
 */

/** What the host knows of the site's need; each `null` where it does not. */
export interface PanelNeed {
  /** The units of a month the customer's bill pays for. */
  readonly monthlyUnitsKwh: number | null;
  readonly loadKw: number | null;
  readonly isHome: boolean | null;
  /** The size past which the incentive grows no more. */
  readonly incentiveCapKw: number | null;
}

/** What the number an offer opens with came from. */
export type PanelStartFrom = 'bill' | 'load' | 'incentive' | 'roof';

export interface PanelStart {
  readonly count: number;
  readonly from: PanelStartFrom;
  /** The most panels it may come to by itself: what the power company lets through. */
  readonly most?: number;
}

/** A layout as the count reads it: how many panels fit, and what the first so many make in a year. */
export interface CountedLayout {
  readonly fits: number;
  readonly watt: number;
  /** The size of the panels that stand beside this layout, on the design's other roofs. */
  readonly standingKw: number;
  /**
   * The yearly kWh of the first 0, 1, 2… panels, with what stands beside them; `null` where the
   * place's energy is not known.
   */
  readonly kwhAfter: readonly number[] | null;
}

/** The units of a year the bill pays for. */
export const yearlyNeedOf = (need: PanelNeed): number | null =>
  need.monthlyUnitsKwh === null || need.monthlyUnitsKwh <= 0
    ? null
    : need.monthlyUnitsKwh * MONTHS_PER_YEAR;

/** The panels that cover a year's units; every panel that fits where they cannot. */
export function panelsCovering(yearlyKwh: number, { fits, kwhAfter }: CountedLayout): number {
  const reached = kwhAfter?.findIndex((kwh) => kwh >= yearlyKwh) ?? -1;
  return reached < 0 ? fits : reached;
}

/**
 * The size a bill's offer never passes by itself: the load, or what the power company raises a load to
 * without being asked, whichever is more. `null` with no load known.
 */
export function offerTopKw(loadKw: number | null, raise: LoadRaiseRule | null): number | null {
  return loadKw === null ? null : Math.max(loadKw, raise?.upToKw ?? 0);
}

/**
 * The number an offer opens with: at least one panel, and never more than fit. Where what stands
 * already meets the need, a person asked for more than it: the whole roof.
 */
export function panelStartOf(
  need: PanelNeed,
  layout: CountedLayout,
  raise: LoadRaiseRule | null,
): PanelStart {
  const { fits, watt, standingKw } = layout;
  const held = (count: number, from: PanelStartFrom): PanelStart =>
    count <= 0 && standingKw > 0
      ? { count: fits, from: 'roof' }
      : { count: Math.min(fits, Math.max(fits > 0 ? 1 : 0, count)), from };
  const yearly = yearlyNeedOf(need);
  if (yearly !== null && layout.kwhAfter !== null) {
    const top = offerTopKw(need.loadKw, raise);
    const covers = panelsCovering(yearly, layout);
    if (top === null) return held(covers, 'bill');
    const most = panelsWithin(top - standingKw, watt);
    return { ...held(Math.min(covers, most), 'bill'), most };
  }
  if (need.loadKw !== null && need.loadKw > 0) {
    return held(panelsWithin(need.loadKw - standingKw, watt), 'load');
  }
  if (need.isHome === true && need.incentiveCapKw !== null) {
    return held(panelsReaching(need.incentiveCapKw - standingKw, watt), 'incentive');
  }
  return held(fits, 'roof');
}
