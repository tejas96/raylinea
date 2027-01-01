import type { TranslatedText } from '@raylinea/contracts';

/**
 * **A time of day**, typed or taken from a list. It reads what people write (`930`, `9.30`, `5 pm`)
 * and shows it by the market's clock. A day and its time are a `DatePicker` and this, side by side.
 */
export interface TimeFieldProps {
  readonly label: TranslatedText;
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
