import type { TranslatedText } from '@raylinea/contracts';

/** "YYYY-MM-DD". */
export type ISODate = string;

/** The month arrows' names, in the reader's language (`packages/i18n`'s `calendarWords`). */
export interface CalendarWords {
  previousMonth: TranslatedText;
  nextMonth: TranslatedText;
}

/** The picker's words: the calendar's, and the field's own two (`datePickerWords`). */
export interface DatePickerWords extends CalendarWords {
  /** The field while no date is chosen: *Select a date*. */
  selectDate: TranslatedText;
  /** The calendar's name when the field has no `label`: *Choose a date*. */
  chooseDate: TranslatedText;
}

export interface CalendarProps {
  words: CalendarWords;
  value?: ISODate;
  onChange: (value: ISODate) => void;
  /** The first and the last day that can be chosen; no month past them can be opened. */
  min?: ISODate;
  max?: ISODate;
}

export interface DatePickerProps extends Omit<CalendarProps, 'words'> {
  words: DatePickerWords;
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

/** The range field's words (`dateRangeWords`). */
export interface DateRangeWords extends CalendarWords {
  /** The field while nothing is chosen: *Select dates*. */
  readonly selectDates: TranslatedText;
  /** Over the calendar, what the next press is. */
  readonly firstDay: TranslatedText;
  readonly lastDay: TranslatedText;
}

/** **From one day to another.** The first press is an end, the second the other, in either order. */
export interface DateRangePickerProps {
  readonly words: DateRangeWords;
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
