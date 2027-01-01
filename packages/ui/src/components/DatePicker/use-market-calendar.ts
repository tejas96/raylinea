import { useT } from '@raylinea/i18n/react';
import { useFormat } from '../LanguageProvider/use-format';
import type { CalendarProps } from './DatePicker.types';
import { dayOf, isoOf } from './iso-day';

/** Sunday first, as `Date.getDay` counts. */
const WEEK = [0, 1, 2, 3, 4, 5, 6] as const;

/** What every calendar takes from the market and its field: names, the week's first day, its two ends. */
export function useMarketCalendar({ min, max }: Pick<CalendarProps, 'min' | 'max'>) {
  const t = useT();
  const format = useFormat();
  const [first, last] = [dayOf(min), dayOf(max)];
  // The market counts from Monday as 1 to Sunday as 7.
  const starts = format.firstDayOfWeek % 7;
  const named = (names: readonly string[]) => (day: Date) =>
    names[(day.getDay() - starts + 7) % 7] ?? '';
  const heading = (month: Date) => format.monthYear(isoOf(month));
  return {
    startMonth: first,
    endMonth: last,
    disabled: [
      ...(first === undefined ? [] : [{ before: first }]),
      ...(last === undefined ? [] : [{ after: last }]),
    ],
    weekStartsOn: WEEK[starts],
    formatters: {
      formatCaption: heading,
      formatWeekdayName: named(format.weekdayNames('narrow')),
    },
    labels: {
      labelPrevious: () => t('date.previousMonth'),
      labelNext: () => t('date.nextMonth'),
      labelGrid: heading,
      labelWeekday: named(format.weekdayNames('long')),
      labelDayButton: (day: Date) => format.date(isoOf(day)),
    },
  };
}
