import type { TranslatedText } from '@raylinea/contracts';

/** The name of a record, read as its title and changed where it stands. */
export interface TitleFieldProps {
  /** Spoken: the title says itself what it is. */
  readonly label: TranslatedText;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly error?: TranslatedText;
  /** Each new number brings the keyboard here. */
  readonly focusRequest?: number;
}
