import type { TranslatedText } from '@raylinea/contracts';

export interface ColourOption<Value extends string = string> {
  readonly value: Value;
  readonly label: TranslatedText;
  /** The colour itself, on a light page and on a dark one. */
  readonly light: string;
  readonly dark: string;
}

/** **One of a few colours**, each as its own dot. Its name is said, and stands beside the row once chosen. */
export interface ColourChoiceProps<Value extends string = string> {
  readonly label: TranslatedText;
  readonly options: readonly ColourOption<Value>[];
  readonly value: Value;
  readonly onChange: (value: Value) => void;
}

/** **Any colour**, by eye or by its code: a company's own. */
export interface ColourFieldProps {
  readonly label: TranslatedText;
  /** `#rrggbb`, as typed; empty for none. */
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** What the press on the colour opens: *Choose a colour*. */
  readonly choose: TranslatedText;
  readonly helper?: TranslatedText;
  readonly error?: TranslatedText;
}
