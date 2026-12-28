import type { TranslatedText } from '@raylinea/contracts';
import type { NumberFieldWords } from '../NumberField/NumberField.types';

/** One end of a range: its box, and what it reports. */
export interface RangeEnd {
  /** *Low*, *High*: over its box, and in its knob's name after the field's own. */
  label: TranslatedText;
  /** The figure, or none: an end never given stands at its end of the track, with its box empty. */
  value?: number;
  error?: TranslatedText;
  /** Each new number moves focus into this end's box (`NumberField`). */
  focusRequest?: number;
  /** Each figure as it is typed, and once when its knob is let go. */
  onCommit: (value: number) => void;
  /** The box was emptied. */
  onClear: () => void;
}

/**
 * A range between two figures: a box for each end, and a track with a knob for each. A knob stops at
 * the other one. A box takes any figure, also one past the track or past the other end, and the caller
 * says in that end's `error` what is wrong with it.
 */
export interface RangeFieldProps {
  label: TranslatedText;
  low: RangeEnd;
  high: RangeEnd;
  /** The track's ends, and the step its knobs move by. */
  min: number;
  max: number;
  step: number;
  unit?: string;
  hint?: TranslatedText;
  disabled?: boolean;
  /** The boxes' own words: `numberFieldWords`. */
  words: NumberFieldWords;
}
