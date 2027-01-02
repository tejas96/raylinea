import type { TranslatedText } from '@raylinea/contracts';
import type { CSSProperties } from 'react';

/** Density mode — expressive is the brand's roomy default, functional the dense working set. */
export type SelectDensity = 'expressive' | 'functional';

export interface SelectOption {
  value: string;
  // biome-ignore lint/plugin/copy-prop-type: an option's name — words, or a fact such as a file's sheet
  label: string;
  /** What choosing it means, as the row's second line. */
  about?: TranslatedText;
  disabled?: boolean;
  /** **Why it cannot be picked** — the row's **second line, under its label**, never a tooltip. */
  disabledReason?: TranslatedText;
}

export interface SelectProps {
  value?: string;
  onChange?: (value: string) => void;
  /** Strings or {value,label,disabled} objects. */
  options: (SelectOption | string)[];
  label?: TranslatedText;
  /** The trigger's words while nothing is picked, where *Select an option* says too little. */
  placeholder?: TranslatedText;
  density?: SelectDensity;
  disabled?: boolean;
  helper?: TranslatedText;
  /** State the problem and the fix. */
  error?: TranslatedText;
  name?: string;
  /**
   * The accessible name where there is **no visible `label`** — a `DataTable` cell editor, whose
   * visible name is the column header. Ignored when `label` is set, so the two cannot disagree.
   */
  ariaLabel?: TranslatedText;
  /** The list is open from the start: the field took the place of words that somebody pressed. */
  startsOpen?: boolean;
}

export interface WebSelectProps extends SelectProps {
  className?: string;
  style?: CSSProperties;
}
