import type { TranslatedText } from '@raylinea/contracts';

/** The field's own words: `timeFieldWords`. */
export interface TimeFieldWords {
  /** The field while no time is chosen: *Select a time*. */
  readonly selectTime: TranslatedText;
  /** The clock that opens the list. */
  readonly open: TranslatedText;
  /** What was typed is no time it takes: *Type a time from 07:00 to 18:00*. */
  readonly none: (from: string, to: string) => TranslatedText;
}

/**
 * **A time of day**, typed or taken from a list. It reads what people write (`930`, `9.30`, `5 pm`)
 * and shows it by the market's clock. A day and its time are a `DatePicker` and this, side by side.
 */
export interface TimeFieldProps {
  readonly label: TranslatedText;
  readonly words: TimeFieldWords;
  /** `HH:mm` on the 24-hour clock, or `null` while none is chosen. */
  readonly value: string | null;
  readonly onChange: (value: string | null) => void;
  /** The minutes between two rows of the list. Any minute can be typed. */
  readonly step?: number;
  /** The first and the last time it takes, as `HH:mm`. */
  readonly from?: string;
  readonly to?: string;
  /** Where the list opens while none is chosen. */
  readonly near?: string;
  readonly disabled?: boolean;
  readonly helper?: TranslatedText;
  readonly error?: TranslatedText;
}
