import type { NothingFits } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { useFormat } from '@raylinea/ui';

/** Why no row of panels fits, with its numbers, and its roof's name where the design has others. */
export function noFitLine(
  fits: NothingFits,
  words: StudioCanvasWords['panel'],
  format: ReturnType<typeof useFormat>,
  units: MeasurementSystem,
) {
  const sides = (...both: readonly [number, number]) =>
    both.map((value) => format.roofLength(value, units, false)).join(' × ');
  if (fits.why === 'shade') {
    return words.noFitOn(fits.name, words.noFitShadeWhy(format.pack.panels.shadeLimitPercent));
  }
  const why = words.noFitWhy(fits.why, {
    gap: format.roofLength(fits.gapM, units, false),
    left: fits.leftM > 0 ? sides(fits.leftM, fits.leftLongM) : null,
    size: sides(fits.needM, fits.longM),
  });
  return words.noFitOn(fits.name, why);
}
