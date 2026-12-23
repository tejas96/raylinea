import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { ActionReasonInput } from '../ActionReason/ActionReason.types';
import type { ShellGlyphName } from '../AppShell/ShellGlyph.icons';

export interface SegmentedOption {
  value: string;
  label: TranslatedText;
  /**
   * BCP-47 tag for this segment's own words when they differ from the page's — a language
   * picker's हिन्दी read under English rules fails the accessible name. Omitted, the segment
   * inherits the document's language.
   */
  lang?: string;
  /**
   * The segment's icon. In an `iconOnly` control it stands for the words, which still name the
   * segment and, on the web, tip it on hover and focus.
   */
  glyph?: ShellGlyphName;
  /**
   * A tabular numeral inside the segment — no pill: a pill inside a 32px pill is mush. It takes
   * `--text-secondary`, because the track is `--canvas-sunken` — a third background, where
   * `--text-tertiary` measures 4.48 — and a count is a value the reader must read.
   */
  count?: number;
  /** Clamp the numeral: `countMax={99}` renders "99+". Unset by default, because a segment
   *  names a panel of records and clamping its total lies. */
  countMax?: number;
  /** Nodes, through `MarkRow`, for anything that is not a count. */
  marks?: ReactNode | ReactNode[];
  /**
   * One segment unavailable. The label stays readable — never `--text-disabled` on this track —
   * and off-ness is carried by a circle-minus glyph inside the segment, not by a colour step.
   */
  disabled?: boolean;
  /**
   * Why it is unavailable — law 9's slot. With a reason the segment is `aria-disabled` and
   * **still focusable**, and the sentence renders under the control, tied to it by
   * `aria-describedby`.
   */
  disabledReason?: ActionReasonInput;
}

export interface SegmentedControlProps {
  /** array of {value,label,count,marks,disabled} — a label is words, so never a bare value string */
  options: SegmentedOption[];
  value: string;
  onChange?: (value: string) => void;
  /**
   * **The field's name** — a real label line above the pill, and the group's accessible name. A
   * required choice needs one: step 3 of the proposal builder puts ONGRID / OFFGRID / HYBRID in
   * this control, and a highlighted field with no name is a highlight of nothing.
   */
  label?: TranslatedText;
  /**
   * The group's spoken name when its visible name sits outside it — a settings row's label to its
   * left — so no second visible line is drawn. It makes the control a field,
   * as `label` does; `label` wins.
   */
  ariaLabel?: TranslatedText;
  /**
   * **The caller's validation failure** — danger ring on the pill container, danger words under
   * it, `aria-invalid` on the group, described rather than announced. The rule kills the
   * Next-disabled rule, so this highlight is the only validation rendering the eleven-step builder
   * has. Same axis as `Input.error`, and nothing to do with `option.disabled`, which is about one
   * segment being unavailable.
   *
   * **A `label` or an `error` makes this control a `radiogroup`** of `radio` segments — one tab
   * stop, arrow keys move the selection, `aria-checked` on each, exactly like `OptionCardGroup`.
   * `aria-invalid` is not supported on `role="group"`, so the field form could not state its own
   * failure while the plain view-switcher form (a row of buttons, no role) is right as it is.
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
