'use client';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { SegmentedControl } from '@raylinea/ui';

/**
 * Metres or feet, one small switch: the person's own pick, kept on their profile, changes every length
 * and height in the studio at once. It stands in the head's end and at the end of Roofs' title;
 * `className` says which, each laying it out for its place.
 */
export function StudioUnitsSwitch({
  className,
  units,
  words,
  onUnits,
}: {
  className: 'hg-studio-units' | 'hg-roofs-units';
  units: MeasurementSystem;
  words: StudioCanvasWords;
  onUnits: (units: MeasurementSystem) => void;
}) {
  return (
    <span className={className}>
      <SegmentedControl
        ariaLabel={words.units}
        value={units}
        options={[
          { value: 'metric', label: words.unitMetres },
          { value: 'imperial', label: words.unitFeet },
        ]}
        onChange={(value) => onUnits(value === 'imperial' ? 'imperial' : 'metric')}
      />
    </span>
  );
}
