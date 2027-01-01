/**
 * `Calendar`'s and `DatePicker`'s own words (`packages/ui`'s `CalendarWords` and
 * `DatePickerWords`): the month arrows, the field's empty words and the calendar's name.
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
