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
