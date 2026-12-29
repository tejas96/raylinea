import {
  type GroundPoint,
  kwhShown,
  kwpShown,
  type PanelKind,
  type PanelRow,
  type PanelsYear,
  panelsYearOf,
  type RoofWay,
  type StudioDocument,
} from '@raylinea/domain';
import type { PanelOffered } from './panel-kind-of';
import type { PanelsTotal, WayUpShown } from './panels-screen-view';
import type { DesignYearRead } from './use-design-year';
import type { PanelSuns } from './use-panel-suns';

/** The design's panels in one line, and what the place people come up opens. */

interface Rows {
  readonly rows: readonly PanelRow[];
  readonly kinds: readonly PanelKind[];
  readonly suns: PanelSuns;
  readonly sun: DesignYearRead;
}

export const standingOf = ({ rows, kinds, suns, sun }: Rows): PanelsYear =>
  panelsYearOf({
    ...{ rows, kinds, kwhPerKwp: sun.value?.kwhPerKwp ?? null },
    worthsOf: (row) => suns.byRow?.get(row)?.worths,
  });

/** The design's panels: how many, what size, and what they make in a year with their own shade. */
export function totalOf(
  input: Rows & { readonly own: PanelOffered | null; readonly empty: PanelsTotal['empty'] },
): PanelsTotal {
  const { own, suns, sun, empty } = input;
  const { count, kw, kwh } = standingOf(input);
  return {
    ...{ count, empty, panel: own, kwp: kwpShown(kw) },
    kwh: kwh === null ? null : kwhShown(kwh),
    energyComing:
      kwh !== null ? suns.coming || sun.losing : sun.value === null ? sun.coming : !suns.failed,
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
