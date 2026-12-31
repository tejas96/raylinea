import { GROUND_REACH_M, type MeasurementSystem, type RoofName } from '@raylinea/domain';
import type { RoofWordsShown } from '@raylinea/i18n';
import type { useFormat } from '@raylinea/ui';

/** How the roof words show a length and a height, in the reader's units: one place for both. */
export function roofWordsShown(
  format: ReturnType<typeof useFormat>,
  units: MeasurementSystem,
  /** The height a roof on the ground starts at, which the line after a close names. */
  startHeightM: number,
  /** Each roof's name as the Roofs list gives it: a tag names a roof the same way. */
  names: readonly RoofName[],
): RoofWordsShown {
  return {
    roofName: (index) => names[index] ?? { kind: 'roof', number: index + 1 },
    length: (metres) => format.roofLength(metres, units, false),
    height: format.roofHeight(startHeightM, units),
    heightOf: (metres) => format.roofHeight(metres, units),
    reach: format.length(GROUND_REACH_M, units),
  };
}
