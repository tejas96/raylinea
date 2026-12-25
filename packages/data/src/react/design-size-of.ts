import { kwhShown, kwpShown, type StudioDocument } from '@raylinea/domain';
import { standingOf } from './panels-total';
import type { DesignSize, YearSaid } from './result-screen-view';
import type { PanelSuns } from './use-panel-suns';
import type { SunYieldRead } from './use-sun-yield';

/** What the year says, by what it waits for: the place's sun first, then the shade on each panel. */
function yearOf(kwh: number | null, suns: PanelSuns, sun: SunYieldRead): YearSaid {
  // Shade that could not be worked out again is that of an older design: its kWh are not this one's.
  if (kwh !== null && !suns.failed)
    return { kind: 'known', kwh: kwhShown(kwh), coming: suns.coming };
  if (sun.stuck !== null) return sun.stuck;
  if (sun.value === null || sun.value.kwhPerKwp === null) {
    return { kind: sun.value === null || sun.coming ? 'coming' : 'unknown' };
  }
  return suns.failed ? { kind: 'failed', retry: suns.again } : { kind: 'coming' };
}

/** How big a design is and what it gives in a year: the sum the Panels step says too. */
export function designSizeOf(
  document: StudioDocument | null,
  suns: PanelSuns,
  sun: SunYieldRead,
): DesignSize {
  const { rows, kinds } = document?.panels ?? { rows: [], kinds: [] };
  const { count, kw, kwh } = standingOf({ rows, kinds, suns, sun });
  return { panels: count, kwp: kwpShown(kw), year: yearOf(kwh, suns, sun) };
}
