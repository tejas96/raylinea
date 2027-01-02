import type { TranslatedText } from '@raylinea/contracts';

/** "YYYY-MM-DD". */
export type ISODate = string;

export interface CalendarProps {
  value?: ISODate;
  onChange: (value: ISODate) => void;
  /** The first and the last day that can be chosen; no month past them can be opened. */
  min?: ISODate;
  max?: ISODate;
  /** The day can be years from now, as the last day of a licence: the year has a list of its own. */
  far?: boolean;
}

export interface DatePickerProps extends CalendarProps {
  label?: TranslatedText;
  disabled?: boolean;
  helper?: TranslatedText;
  error?: TranslatedText;
}

/** Two days and all between them, in their order; one day is the same at both ends. */
export interface DateRange {
  readonly from: ISODate;
  readonly to: ISODate;
}

/** A range that is asked for often, by its name: *Last month*. */
export interface DateRangePreset {
  readonly key: string;
  readonly label: TranslatedText;
  /** `null` takes the dates away: *Any time*. */
  readonly range: DateRange | null;
}

/** **From one day to another.** The first press is an end, the second the other, in either order. */
export interface DateRangePickerProps {
  /** Among filters: the label is the field's own words, and not a line above it. */
  readonly inBar?: boolean;
  readonly value: DateRange | null;
  readonly onChange: (value: DateRange | null) => void;
  readonly presets?: readonly DateRangePreset[];
  /** The first and the last day that can be chosen; no month past them can be opened. */
  readonly min?: ISODate;
  readonly max?: ISODate;
  readonly label: TranslatedText;
  readonly disabled?: boolean;
  readonly helper?: TranslatedText;
  readonly error?: TranslatedText;
}
