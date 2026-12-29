import { type EnergyShown, energyShownOf, type StudioDocument } from '@raylinea/domain';
import { standingOf } from './panels-total';
import type { DesignYearRead } from './use-design-year';
import type { PanelSuns } from './use-panel-suns';

/**
 * A design's year with its losses, as the energy window shows it and as a version of the design keeps it: one
 * reading, so that the two say the same numbers. `null` where its server told no year before losses.
 */
export function energyShownNow({
  document,
  kwh,
  suns,
  sun,
}: {
  readonly document: StudioDocument | null;
  /** The year as every step shows it. */
  readonly kwh: number;
  readonly suns: PanelSuns;
  readonly sun: DesignYearRead;
}): EnergyShown | null {
  const { losses, value } = sun;
  const bare = value?.bare ?? null;
  const { rows, kinds } = document?.panels ?? { rows: [], kinds: [] };
  const { kw } = standingOf({ rows, kinds, suns, sun });
  if (losses === null || bare === null || kw === 0) return null;
  return energyShownOf({ losses, bare, kw, kwh });
}
