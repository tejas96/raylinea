import type { TranslatedText } from '@raylinea/contracts';
import type { ShellGlyphName } from '../AppShell/ShellGlyph.icons';

export interface SegmentedOption<Value extends string = string> {
  value: Value;
  label: TranslatedText;
  /**
   * The segment's icon. In an `iconOnly` control it stands for the words, which still name the
   * segment and, on the web, tip it on hover and focus.
   */
  glyph?: ShellGlyphName;
  /**
   * A tabular numeral inside the segment, in the segment's own ink. No pill: inside the thumb it
   * is mush.
   */
  count?: number;
  /**
   * One segment unavailable. The label stays readable — never `--text-disabled` on this track —
   * and off-ness is carried by a circle-minus glyph inside the segment, not by a colour step.
   */
  disabled?: boolean;
  /**
   * Why it is unavailable. With a reason the segment is `aria-disabled` and
   * **still focusable**, and the sentence renders under the control, tied to it by
   * `aria-describedby`.
   */
  disabledReason?: TranslatedText;
}

export interface SegmentedControlProps<Value extends string = string> {
  options: readonly SegmentedOption<Value>[];
  /** The option in hand; `null` while none is chosen yet, and then no thumb is drawn. */
  value: Value | null;
  onChange?: (value: Value) => void;
  /** The field's name: a line above the track, and the group's accessible name. It makes the control a field. */
  label?: TranslatedText;
  /**
   * The group's spoken name when its visible name sits outside it — a settings row's label to its
   * left — so no second visible line is drawn. It makes the control a field,
   * as `label` does; `label` wins.
   */
  ariaLabel?: TranslatedText;
  /**
   * The caller's validation failure: a danger ring on the track, danger words under it and
   * `aria-invalid` on the group. It makes the control a field, as `label` does. An option that is
   * off is `option.disabled`, not this.
   */
  error?: TranslatedText;
  /**
   * Each segment shows its `glyph` alone — the appearance's monitor, sun and moon — named by its
   * words, a square segment on the same track.
   */
  iconOnly?: boolean;
  /**
   * The track takes its holder's whole width and its segments share it equally — the sidebar foot's
   * theme switch, as wide as the account under it. Without it the track hugs its segments.
   */
  fill?: boolean;
}
