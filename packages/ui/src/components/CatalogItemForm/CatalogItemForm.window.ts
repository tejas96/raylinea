import type { ItemDraft, ItemDraftEvent } from '@raylinea/domain';
import type { RangeFieldProps, RangeValue } from '../RangeField/RangeField.types';
import type { SpecCell } from './CatalogItemForm.layout';
import { type SpecCellFacts, specFailureOf } from './CatalogItemForm.logic';

/** The MPPT window's track: 0 to 1,500 V, where a ground plant's inverter ends. The thumbs move by a volt; a
 * box takes the datasheet's own number. */
export const MPPT_WINDOW = { min: 0, max: 1500, step: 1 } as const;

/** The window's two ends as `RangeField` takes them: none while both are unset, an unset end at its track's end. */
export function windowAt(draft: ItemDraft): RangeValue | null {
  const low = draft.spec['mppt.minV'];
  const high = draft.spec['mppt.maxV'];
  if (typeof low !== 'number' && typeof high !== 'number') return null;
  return [
    typeof low === 'number' ? low : MPPT_WINDOW.min,
    typeof high === 'number' ? high : MPPT_WINDOW.max,
  ];
}

/**
 * A committed window as draft events: once either end is set, both ends are held exactly as drawn,
 * so what the boxes show is what the judge reads — an end left at its track's end included.
 */
export function windowEvents(draft: ItemDraft, [low, high]: RangeValue): ItemDraftEvent[] {
  const ends = [
    ['mppt.minV', low],
    ['mppt.maxV', high],
  ] as const;
  return ends.flatMap(([path, value]): ItemDraftEvent[] =>
    draft.spec[path] === value ? [] : [{ type: 'spec', path, value }],
  );
}

/**
 * The inverter's MPPT window: two typed ends on the board's track, each written back as it changes.
 * The track has no readout of its own words, so an untouched pair shows none.
 */
export function windowFieldOf(
  { draft, words, failures, disabled, onChange }: SpecCellFacts,
  cell: SpecCell,
): RangeFieldProps {
  return {
    label: words.mpptWindow,
    value: windowAt(draft),
    ...MPPT_WINDOW,
    unit: words.fields['mppt.minV']?.unit ?? undefined,
    boxes: true,
    ends: 'free',
    boxLabels: [words.low, words.high],
    hint: words.copied ?? undefined,
    error: specFailureOf(failures, cell),
    disabled,
    onCommit: (value) => {
      for (const event of windowEvents(draft, value)) onChange(event);
    },
  };
}
