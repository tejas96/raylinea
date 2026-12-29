import type { DesignCount } from '@raylinea/contracts';
import { type Bom, type StudioDocument, yearMonthsOf } from '@raylinea/domain';
import type { DesignSize } from './result-screen-view';
import type { DesignYearRead } from './use-design-year';
import type { PanelSuns } from './use-panel-suns';

/** What a design counts, as the version of it keeps it: the numbers of the screen, each line before any change of a person. */
export function designCountOf(
  bom: Bom,
  document: StudioDocument,
  { year }: DesignSize,
  { suns, sun }: { readonly suns: PanelSuns; readonly sun: DesignYearRead },
): DesignCount {
  const { rows, kinds } = document.panels ?? { rows: [], kinds: [] };
  const place = sun.value?.months ?? null;
  const known = year.kind === 'known' && !year.coming ? year.kwh : null;
  const months = (kwh: number) =>
    place &&
    yearMonthsOf({ rows, kinds, place, kwh, monthsOf: (row) => suns.byRow?.get(row)?.months });
  return {
    energy:
      known === null
        ? null
        : {
            ...{ kwh: known, months: months(known)?.slice() ?? null },
            yearlyFallPercent: sun.fall.percent,
          },
    lines: bom.groups.flatMap(({ group, lines }) =>
      lines.map(({ key, part, name, make, item, spec, qty, wastage, order, unit }) => ({
        ...{ group, key, part, name, make, item, qty, wastage, order, unit },
        spec: spec && { ...spec },
      })),
    ),
    left: bom.left.map((left) => ({ ...left })),
  };
}
