import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';

export interface ComboboxOption {
  readonly value: string;
  // biome-ignore lint/plugin/copy-prop-type: words, or a fact such as a customer's name
  readonly label: string;
  /** What tells two alike apart: a place, a phone number. It is searched too. */
  readonly about?: string;
  readonly disabled?: boolean;
  /** **Why it cannot be chosen**, as the row's second line. */
  readonly disabledReason?: TranslatedText;
}

/** The field's own words: `comboboxWords`. */
export interface ComboboxWords {
  /** The mark that opens the list. */
  readonly open: TranslatedText;
  readonly clear: TranslatedText;
  /** Nothing fits the words; with none typed, the list itself is empty. */
  readonly none: (query: string) => TranslatedText;
  readonly waiting: TranslatedText;
  readonly failed: TranslatedText;
  readonly retry: TranslatedText;
  /** The × of one that is chosen: *Remove Priya Shah*. */
  readonly remove: (name: string) => TranslatedText;
}

/** A list too long to send whole: the server finds in it. */
export interface ComboboxSearch {
  /** Each change of the typed words, and `''` once one is chosen. */
  readonly onQuery: (query: string) => void;
  /** What it found for them. While the next answer is out, the rows of the last one stay. */
  readonly found: Read<readonly ComboboxOption[]>;
}

/** The last row, when no option is called what was typed. */
export interface ComboboxAdd {
  /** *Add “Hill House”*. */
  readonly label: (query: string) => TranslatedText;
  readonly onAdd: (query: string) => void;
}

export interface ComboboxShared {
  readonly label: TranslatedText;
  /** The whole list, which the field finds in itself, or a server's. */
  readonly options: readonly ComboboxOption[] | ComboboxSearch;
  /** What to type: *Name, phone or city*. */
  readonly placeholder: TranslatedText;
  readonly words: ComboboxWords;
  readonly add?: ComboboxAdd;
  readonly disabled?: boolean;
  readonly helper?: TranslatedText;
  /** State the problem and the fix. */
  readonly error?: TranslatedText;
}

/**
 * **One of many, found by typing.** A short list that fits in view is a `Select`. What is chosen is
 * the option itself, not its `value`: a found list does not hold it for long.
 */
export interface ComboboxProps extends ComboboxShared {
  readonly value: ComboboxOption | null;
  readonly onChange: (value: ComboboxOption | null) => void;
}

/** **Some of many, found by typing.** They stand in the field, each with its own ×. */
export interface MultiComboboxProps extends ComboboxShared {
  readonly value: readonly ComboboxOption[];
  readonly onChange: (value: readonly ComboboxOption[]) => void;
}
