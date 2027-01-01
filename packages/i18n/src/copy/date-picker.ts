/**
 * `Calendar`'s, `DatePicker`'s and `DateRangePicker`'s own words (`packages/ui`'s `CalendarWords`,
 * `DatePickerWords` and `DateRangeWords`): the month arrows, the field's empty words, the calendar's
 * name, and which end of a range to choose.
 */
import type { Translator } from '../runtime';

const CALENDAR = {
  previousMonth: /*i18n*/ { id: 'Previous month' },
  nextMonth: /*i18n*/ { id: 'Next month' },
} as const;

const DATE_PICKER = {
  selectDate: /*i18n*/ { id: 'Select a date' },
  chooseDate: /*i18n*/ { id: 'Choose a date' },
} as const;

const DATE_RANGE = {
  selectDates: /*i18n*/ { id: 'Select dates' },
  firstDay: /*i18n*/ { id: 'Choose the first day' },
  lastDay: /*i18n*/ { id: 'Choose the last day' },
} as const;

/** Every word `Calendar` says on its own, in the reader's language — its `words` prop. */
export function calendarWords(t: Translator['t']) {
  return { previousMonth: t(CALENDAR.previousMonth), nextMonth: t(CALENDAR.nextMonth) };
}

/** Every word `DatePicker` says on its own — its `words` prop, its calendar's words within. */
export function datePickerWords(t: Translator['t']) {
  return {
    ...calendarWords(t),
    selectDate: t(DATE_PICKER.selectDate),
    chooseDate: t(DATE_PICKER.chooseDate),
  };
}

/** Every word `DateRangePicker` says on its own — its `words` prop, its calendar's words within. */
export function dateRangeWords(t: Translator['t']) {
  return {
    ...calendarWords(t),
    selectDates: t(DATE_RANGE.selectDates),
    firstDay: t(DATE_RANGE.firstDay),
    lastDay: t(DATE_RANGE.lastDay),
  };
}
