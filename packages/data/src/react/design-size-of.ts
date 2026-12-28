import { kwhShown, kwpShown, type StudioDocument } from '@raylinea/domain';
import type { YearSaid } from './energy-view';
import { standingOf } from './panels-total';
import type { DesignSize } from './result-screen-view';
import type { DesignYearRead } from './use-design-year';
import type { PanelSuns } from './use-panel-suns';

/** What the year says, by what it waits for: the place's sun first, then the shade on each panel. */
function yearOf(kwh: number | null, suns: PanelSuns, sun: DesignYearRead): YearSaid {
  // Shade that could not be worked out again is that of an older design: its kWh are not this one's.
  if (kwh !== null && !suns.failed)
    return { kind: 'known', kwh: kwhShown(kwh), coming: suns.coming || sun.losing };
  if (sun.stuck !== null) return sun.stuck;
  if (sun.value === null || sun.value.kwhPerKwp === null) {
    return { kind: sun.value === null || sun.coming ? 'coming' : 'unknown' };
  }
  return suns.failed ? { kind: 'failed', retry: suns.again } : { kind: 'coming' };
}

/**
 * Whether what a design makes in a year is still worked out. Also while the place's own sun is still asked: what
 * goes out waits for it, and has the district's where it stays out.
 */
export const yearComingOf = (year: YearSaid, sun: Pick<DesignYearRead, 'coming'>): boolean =>
  year.kind === 'coming' || (year.kind === 'known' && (year.coming || sun.coming));

/** How big a design is and what it gives in a year: the sum the Panels step says too. */
export function designSizeOf(
  document: StudioDocument | null,
  suns: PanelSuns,
  sun: DesignYearRead,
): DesignSize {
  const { rows, kinds } = document?.panels ?? { rows: [], kinds: [] };
  const { count, kw, kwh } = standingOf({ rows, kinds, suns, sun });
  return { panels: count, kwp: kwpShown(kw), year: yearOf(kwh, suns, sun) };
}
