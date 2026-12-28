import type { TranslatedText } from '@raylinea/contracts';
import type { RangeEnd, RangeFieldProps } from '../RangeField/RangeField.types';
import { figureAt, focusFor, type SpecCellFacts } from './CatalogItemForm.logic';

/** The MPPT window's track: 0 to 1,500 V, where a ground plant's inverter ends. The knobs move by a volt; a
 * box takes the datasheet's own number. */
const MPPT_WINDOW = { min: 0, max: 1500, step: 1 } as const;

/** The inverter's MPPT window: two typed ends under one track, each its own field of the draft. */
export function windowFieldOf({
  draft,
  words,
  failures,
  focus,
  disabled,
  onChange,
}: SpecCellFacts): RangeFieldProps {
  const end = (path: 'mppt.minV' | 'mppt.maxV', label: TranslatedText): RangeEnd => ({
    label,
    value: figureAt(draft, path),
    error: failures[`spec.${path}`],
    focusRequest: focusFor(focus, `spec.${path}`),
    onCommit: (value) => onChange({ type: 'spec', path, value }),
    onClear: () => onChange({ type: 'spec', path, value: null }),
  });
  return {
    label: words.mpptWindow,
    low: end('mppt.minV', words.low),
    high: end('mppt.maxV', words.high),
    ...MPPT_WINDOW,
    unit: words.fields['mppt.minV']?.unit ?? undefined,
    hint: words.copied ?? undefined,
    disabled,
    words: words.numberField,
  };
}
