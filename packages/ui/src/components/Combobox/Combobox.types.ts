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

/** A list too long to send whole: the server finds in it. */
export interface ComboboxSearch {
  /** Each change of the typed words, and `''` once one is chosen. */
  readonly onQuery: (query: string) => void;
  /** What it found for them. While the next answer is out, the rows of the last one stay. */
  readonly found: Read<readonly ComboboxOption[]>;
  /** What an empty list says instead of "nothing found": that one types first, or that nobody searches now. */
  readonly none?: TranslatedText | undefined;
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
  readonly add?: ComboboxAdd;
  /** The list is open at once: somebody has just asked for it. */
  readonly startsOpen?: boolean;
  readonly disabled?: boolean;
  readonly helper?: TranslatedText;
  /** State the problem and the fix. */
  readonly error?: TranslatedText | undefined;
}

/**
 * **One of many, found by typing.** A short list that fits in view is a `Select`. What is chosen is
 * the option itself, not its `value`: a found list does not hold it for long.
 */
export interface ComboboxProps extends ComboboxShared {
  readonly value: ComboboxOption | null;
  readonly onChange: (value: ComboboxOption | null) => void;
  /** Each new number moves the keyboard into the field, as in `Input`. */
  readonly focusRequest?: number | undefined;
  /** `false` for a field that always has a value: another one is chosen, and none is no answer. */
  readonly canClear?: boolean;
}

/** **Some of many, found by typing.** They stand in the field, each with its own ×. */
export interface MultiComboboxProps extends ComboboxShared {
  readonly value: readonly ComboboxOption[];
  readonly onChange: (value: readonly ComboboxOption[]) => void;
}
