import { panelsIn } from './panel-rows';
import { kwOfPanels } from './panel-size';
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
