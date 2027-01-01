import type { TranslatedText } from '@raylinea/contracts';

export interface Choice<Value extends string = string> {
  readonly value: Value;
  // biome-ignore lint/plugin/copy-prop-type: words, or a fact such as a person's name
  readonly label: string;
  /** What it means, where the name alone does not say it. */
  readonly about?: TranslatedText;
  readonly disabled?: boolean;
  /** **Why it cannot be chosen**, under its name. */
  readonly disabledReason?: TranslatedText;
}

interface GroupProps<Value extends string> {
  /** The question the choices answer. */
  readonly label: TranslatedText;
  readonly options: readonly Choice<Value>[];
  readonly disabled?: boolean;
  readonly helper?: TranslatedText;
  /** State the problem and the fix. */
  readonly error?: TranslatedText;
}

/**
 * **One of a few, every one in view with what it means.** Two to four short names are a
 * `SegmentedControl`, a longer list is a `Select`, and one to be found by typing is a `Combobox`.
 */
export interface RadioGroupProps<Value extends string = string> extends GroupProps<Value> {
  /** `null` until the person chooses. */
  readonly value: Value | null;
  readonly onChange: (value: Value) => void;
}

/** **Any number of a few**, every one in view. */
export interface CheckboxGroupProps<Value extends string = string> extends GroupProps<Value> {
  readonly value: readonly Value[];
  /** What is chosen now, in the order of `options`. */
  readonly onChange: (value: readonly Value[]) => void;
  /** The line over them that chooses all or none: *All papers*. */
  readonly all?: TranslatedText;
}
