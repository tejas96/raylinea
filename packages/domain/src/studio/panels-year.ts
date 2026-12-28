import { panelsIn } from './panel-rows';
import { kwhPartStep, kwOfPanels } from './panel-size';
import type { PanelKind, PanelRow } from './panels';

/**
 * How big a design is and what it gives in a year: every place that says one of the two reads this sum, on a
 * screen as on the server.
 */

export interface YearAsk {
  readonly rows: readonly Pick<PanelRow, 'id' | 'kind' | 'form' | 'across' | 'up' | 'out'>[];
  readonly kinds: readonly Pick<PanelKind, 'id' | 'spec'>[];
  /** The sun of each panel of a row, as a share of the best at the place; `undefined`: not worked out. */
  readonly worthsOf: (row: string) => Iterable<number> | undefined;
  /** What one kWp gives in a year in the best sun of the place; `null`: not known there. */
  readonly kwhPerKwp: number | null;
}

/** Some rows' size, and what they make in a year with their own shade; `kwh`: `null` while not known. */
export interface PanelsYear {
  readonly count: number;
  readonly kw: number;
  readonly kwh: number | null;
}

export function panelsYearOf({ rows, kinds, worthsOf, kwhPerKwp }: YearAsk): PanelsYear {
  const watts = new Map(kinds.map((kind) => [kind.id, kind.spec.watt ?? 0]));
  let [count, kw, kwh] = [0, 0, 0];
  let known = kwhPerKwp !== null;
  for (const row of rows) {
    const panels = panelsIn(row);
    const watt = watts.get(row.kind) ?? 0;
    count += panels;
    kw += kwOfPanels(panels, watt);
    const worths = worthsOf(row.id);
    if (worths === undefined) {
      known = false;
      continue;
    }
    let sun = 0;
    for (const worth of worths) sun += worth;
    kwh += sun * kwOfPanels(1, watt) * (kwhPerKwp ?? 0);
  }
  return { count, kw, kwh: known ? kwh : null };
}

/** What a design's months are worked out from. */
export interface MonthsAsk extends Pick<YearAsk, 'rows' | 'kinds'> {
  /** The sun of a row in each month (`PlacedRowSun.months`); `undefined`: not worked out. */
  readonly monthsOf: (row: string) => ArrayLike<number> | undefined;
  /** The place's own year, month by month. */
  readonly place: readonly number[];
  /** The design's year, as it is shown. */
  readonly kwh: number;
}

/**
 * A design's year as its twelve months, in round kWh that add up to it (`kwhPartStep`), so a proposal says the
 * same months as the studio: the months of the place, each with the shade the panels have in it. A tilt counts the same in each month: its yield is known for the year alone.
 * `null` while a row's sun is not worked out, or no month has any.
 */
export function yearMonthsOf({
  rows,
  kinds,
  monthsOf,
  place,
  kwh,
}: MonthsAsk): readonly number[] | null {
  const watts = new Map(kinds.map((kind) => [kind.id, kind.spec.watt ?? 0]));
  const weights = place.map(() => 0);
  for (const row of rows) {
    const suns = monthsOf(row.id);
    if (suns === undefined) return null;
    place.forEach((yielded, month) => {
      weights[month] =
        (weights[month] ?? 0) + yielded * (suns[month] ?? 0) * (watts.get(row.kind) ?? 0);
    });
  }
  const step = kwhPartStep(kwh);
  return sharedOut(Math.round(kwh / step), weights)?.map((each) => each * step) ?? null;
}

/** A whole number shared out by weight in whole numbers that add up to it: what is left over goes to the largest rests. */
export function sharedOut(whole: number, weights: readonly number[]): readonly number[] | null {
  const all = weights.reduce((sum, weight) => sum + weight, 0);
  if (all <= 0) return null;
  const parts = weights.map((weight, at) => {
    const part = (whole * weight) / all;
    return { at, floor: Math.floor(part), rest: part - Math.floor(part) };
  });
  const left = whole - parts.reduce((sum, { floor }) => sum + floor, 0);
  const more = new Set(
    [...parts]
      .sort((a, b) => b.rest - a.rest || a.at - b.at)
      .slice(0, left)
      .map(({ at }) => at),
  );
  return parts.map(({ at, floor }) => floor + (more.has(at) ? 1 : 0));
}
