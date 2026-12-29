import { sunHoursOf } from './house-sun-days';
import type { SunDayEnd, SunDayFacts } from './house-sun-facts';
import { hourSharesOf } from './house-sun-hours';
import type { HouseSun, RowShares, SunHourAt } from './house-sun-read';
import { scanCastersOf } from './house-sun-scan';
import { chiefSources } from './house-sun-source';
import { shadeTakenOf } from './house-sun-taken';
import type { OfferWork } from './panel-offers-work';
import { cellPlace, filledCells } from './panel-rows';
import { type RowSun, sunWithRows } from './panel-sun';
import { type PanelDesign, rowsPlaced, sunsOfPlaced } from './panel-work';
import type { PanelKind, PanelRow } from './panels';

/**
 * The sun and the shade on a house as its customer sees them, off the page's thread: the numbers, and what the
 * pictures are drawn from, each panel's share by its row and its place there.
 */

/** The rows it is asked for, with their panels, and the clock of their site. */
export interface HouseSunAsk {
  readonly rows: readonly PanelRow[];
  readonly kinds: readonly PanelKind[];
  readonly timeZone: string;
}

/** The shares of a year over all panels: each counts for what it would make in full sun. */
function yearOf(suns: readonly RowSun[], placed: ReturnType<typeof rowsPlaced>, ask: HouseSunAsk) {
  let [kept, all, least] = [0, 0, 1];
  const wattsOf = new Map(ask.kinds.map(({ id, spec }) => [id, spec.watt]));
  const shares = placed.map(({ on: { lay, row } }, r) => {
    const into = new Float32Array(lay.across * lay.tiers * lay.sides.length);
    for (const panel of suns[r]?.panels ?? []) {
      const share = sunWithRows(panel);
      const full =
        (suns[r]?.planeShares[cellPlace(lay, panel.cell).side] ?? 1) * (wattsOf.get(row.kind) ?? 1);
      into[panel.cell] = share;
      kept += share * full;
      all += full;
      least = Math.min(least, share);
    }
    return into;
  });
  return { shares, share: all === 0 ? 1 : kept / all, least };
}

function dayOf(hours: HouseSun['hours'], end: SunDayEnd, placed: ReturnType<typeof rowsPlaced>) {
  const own = hours.filter((hour) => hour.end === end);
  const facts = own.map(({ hour, clock, shares }) => {
    const shaded = placed.reduce((sum, { id, on }) => {
      const row = shares.get(id);
      return sum + filledCells(on.row).filter((cell) => (row?.[cell] ?? 1) < 1).length;
    }, 0);
    return [hour, { clock, shaded }] as const;
  });
  const { month } = own[0] as SunHourAt;
  return { month, hours: Object.fromEntries(facts) as SunDayFacts['hours'] };
}

/** `null` where the design has no panel, or its place has a day with too little sun. */
export function houseSunOf(
  design: PanelDesign,
  work: OfferWork,
  ask: HouseSunAsk,
): HouseSun | null {
  const placed = rowsPlaced(work, ask.rows, ask.kinds);
  const at = sunHoursOf(design.place, ask.timeZone, design.year);
  const suns = sunsOfPlaced(work, placed);
  const panels = suns.reduce((sum, row) => sum + row.panels.length, 0);
  if (at === null || panels === 0) return null;
  const standing = placed.map(({ on }) => on);
  const byRow = (shares: readonly Float32Array[]): RowShares =>
    new Map(placed.map(({ id }, r) => [id, shares[r] ?? new Float32Array()]));
  const { shares, share, least } = yearOf(suns, placed, ask);
  const read = hourSharesOf(work, standing, at);
  const hours = at.map((hour, h) => ({ ...hour, shares: byRow(read[h] ?? []) }));
  return {
    facts: {
      ...{ panels, share, least },
      scanned: design.drawn !== null && work.input.blockers !== null,
      from: chiefSources(shadeTakenOf(design, work, standing, suns)),
      days: {
        longest: dayOf(hours, 'longest', placed),
        shortest: dayOf(hours, 'shortest', placed),
      },
    },
    year: byRow(shares),
    hours,
    scan: design.drawn === null ? null : scanCastersOf(work, standing, at),
  };
}
