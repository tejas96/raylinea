import {
  type GroundPoint,
  kwhShown,
  kwOfPanels,
  kwpShown,
  type PanelKind,
  type PanelRow,
  panelsIn,
  type RoofWay,
  type StudioDocument,
} from '@raylinea/domain';
import type { PanelOffered } from './panel-kind-of';
import type { PanelsTotal, WayUpShown } from './panels-screen-view';
import type { PanelSuns } from './use-panel-suns';
import type { SunYieldRead } from './use-sun-yield';

/** The design's panels in one line, and what the place people come up opens. */

interface Rows {
  readonly rows: readonly PanelRow[];
  readonly kinds: readonly PanelKind[];
  readonly suns: PanelSuns;
  readonly sun: SunYieldRead;
}

/** Some rows' size, and what they make in a year with their own shade; `kwh`: `null` while not known. */
export interface Standing {
  readonly count: number;
  readonly kw: number;
  readonly kwh: number | null;
}

export function standingOf({ rows, kinds, suns, sun }: Rows): Standing {
  const watts = new Map(kinds.map((kind) => [kind.id, kind.spec.watt ?? 0]));
  const yearly = sun.value?.kwhPerKwp ?? null;
  let [count, kw, kwh] = [0, 0, 0];
  let known = yearly !== null;
  for (const row of rows) {
    const panels = panelsIn(row);
    const watt = watts.get(row.kind) ?? 0;
    count += panels;
    kw += kwOfPanels(panels, watt);
    const worths = suns.byRow?.get(row.id)?.worths;
    if (worths === undefined) known = false;
    else kwh += worths.reduce((sum, worth) => sum + worth, 0) * kwOfPanels(1, watt) * (yearly ?? 0);
  }
  return { count, kw, kwh: known ? kwh : null };
}

/** The design's panels: how many, what size, and what they make in a year with their own shade. */
export function totalOf(
  input: Rows & { readonly own: PanelOffered | null; readonly empty: PanelsTotal['empty'] },
): PanelsTotal {
  const { own, suns, sun, empty } = input;
  const { count, kw, kwh } = standingOf(input);
  return {
    ...{ count, empty, panel: own, kwp: kwpShown(kw) },
    kwh: kwh === null ? null : kwhShown(kwh),
    energyComing: kwh !== null ? suns.coming : sun.value === null ? sun.coming : !suns.failed,
  };
}

/** What the roof says while it waits for the place people come up, and once it has one. */
export function wayUpOf(
  document: StudioDocument | null,
  rows: readonly PanelRow[],
  ways: readonly RoofWay[] | null,
): WayUpShown {
  const on = new Set(rows.map((row) => row.on));
  const places = (document?.panels?.safety.waysUp ?? [])
    .filter((way) => on.has(way.on))
    .map((way): { roof: string; at: GroundPoint } => ({ roof: way.on, at: way.at }));
  if (places.length === 0) return { places, said: 'tap' };
  if (ways === null) return { places, said: 'looking' };
  return { places, said: { shut: ways.reduce((sum, way) => sum + way.shut.length, 0) } };
}
