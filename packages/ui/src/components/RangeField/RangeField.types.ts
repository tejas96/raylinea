import type { TranslatedText } from '@raylinea/contracts';
/** `[lo, hi]` — the whole value, in one tuple. */
export type RangeValue = [number, number];

/**
 * **Two-ended numeric range** — the control the system was missing, so *"key spec
 * ranges (e.g. wattage, technology)"* had no input at all.
 *
 * Two ways in, one value out: the track is the coarse gesture, the two boxes are the exact one, and
 * both write the same `[lo, hi]`. Both obey the commit-once law — `onInput` live during a drag,
 * `onCommit` once when it ends; the boxes commit on blur or Enter only and restore the last good
 * value when emptied.
 *
 * **The thumbs cannot cross.** A thumb dragged past its partner pins rather than swapping, because a
 * swap loses which handle the user is holding. A typed value past the other end is clamped to it, or
 * kept as typed where the caller judges the pair (`ends`).
 */
export interface RangeFieldProps {
  /** `[lo, hi]`, or `null` for the whole span — which is what an untouched filter dimension is. */
  value?: RangeValue | null;
  /** Live signal — fires continuously during a drag. Same split as `Slider`. */
  onInput?: (value: RangeValue) => void;
  /** Fires once: pointer release, key release, blur, or a typed box committing. */
  onCommit?: (value: RangeValue) => void;
  /** Default 0. */
  min?: number;
  /** Default 100. */
  max?: number;
  /** Default 1. */
  step?: number;
  /** The field's name — drawn over the track and named in each thumb's accessible name. */
  label?: TranslatedText;
  unit?: string;
  hint?: TranslatedText;
  /** What is wrong with the pair, in words: drawn under the field in the danger ink, announced, and in place of the hint. */
  error?: TranslatedText;
  /** Formats the readout and the accessible value text — `v => money(v)`, `v => v + " W"`. */
  format?: (value: number) => string;
  /** The two typed boxes under the track. Keep them: a gloved thumb drags, a keyboard types. */
  boxes?: boolean;
  /**
   * What a box does with a number past the other end or past the track: `pinned` (the default, a
   * filter's) clamps it, to the step; `free` (a form's) keeps every figure as typed, one below the track
   * or between two steps too, and the caller says in `error` what is wrong.
   */
  ends?: 'pinned' | 'free';
  /** The two ends' names — *From*, *To* — on the boxes and in each thumb's accessible name. */
  boxLabels: [TranslatedText, TranslatedText];
  disabled?: boolean;
  /** What the readout says when the pair still covers the whole span — *Any*. Without it, nothing. */
  anyLabel?: TranslatedText;
}

/* The inner parts' contracts (Law 7): both halves of a part implement the one interface. */

export interface RangeEndBoxProps {
  label: TranslatedText;
  value: number;
  /** This end's own window: the other end is the bound it may not cross, unless the ends are `free`. */
  min: number;
  max: number;
  step: number;
  unit?: string;
  disabled?: boolean;
  onCommit: (value: number) => void;
}
