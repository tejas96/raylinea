import type { TranslatedText } from '@raylinea/contracts';

export interface FilterOption {
  readonly value: string;
  // biome-ignore lint/plugin/copy-prop-type: an option's name — words, or a fact such as a person's name
  readonly label: string;
  /** How many records it would leave. */
  readonly count?: number;
}

interface FilterBase {
  readonly key: string;
  /** What is asked about: the stage, the person, the city. */
  readonly label: TranslatedText;
  readonly options: readonly FilterOption[];
}

/** One that takes many answers, or one with a single answer and a first line that asks for none. */
export type Filter =
  | (FilterBase & {
      readonly many: true;
      readonly chosen: readonly string[];
      readonly onChange: (chosen: readonly string[]) => void;
    })
  | (FilterBase & {
      readonly many?: false;
      readonly chosen: string | null;
      readonly onChange: (chosen: string | null) => void;
      /** The line that takes the filter off: "Any time". */
      readonly any: TranslatedText;
    });

export interface FilterSearch {
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** What can be typed: "Name, phone or city". */
  readonly placeholder: TranslatedText;
  readonly clearLabel: TranslatedText;
}

export interface FilterBarWords {
  readonly clear: TranslatedText;
  /** A filter's button as it is said: its name, then what is chosen. */
  readonly chosen: (filter: string, answers: string) => TranslatedText;
  /** What the button shows once more than one is chosen: "3 chosen". */
  readonly many: (count: number) => TranslatedText;
}

/**
 * **What a list is asked**, over it on one line: some letters, then a button for each question. A
 * button says its answer, so the list never hides why it is short.
 */
export interface FilterBarProps {
  /** The bar's spoken name. */
  readonly label: TranslatedText;
  readonly search?: FilterSearch;
  readonly filters: readonly Filter[];
  /** Takes every filter off at once, the letters too. It is there only while one is on. */
  readonly onClear: () => void;
  readonly words: FilterBarWords;
}
