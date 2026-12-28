import { Calendar as BaseCalendar } from '../../shadcn/calendar';
import { useFormat } from '../MarketProvider/market-context';
import type { CalendarProps } from './DatePicker.types';
import { dayOf, isoOf } from './iso-day';

/** Sunday first, as `Date.getDay` counts. */
const WEEK = [0, 1, 2, 3, 4, 5, 6] as const;

/** One month. The market says the week's first day, and names the months and the days. */
export function Calendar({ words, value, onChange, min, max }: CalendarProps) {
  const format = useFormat();
  const chosen = dayOf(value);
  const [first, last] = [dayOf(min), dayOf(max)];
  // The market counts from Monday as 1 to Sunday as 7.
  const starts = format.firstDayOfWeek % 7;
  const named = (names: readonly string[]) => (day: Date) =>
    names[(day.getDay() - starts + 7) % 7] ?? '';
  const heading = (month: Date) => format.monthYear(isoOf(month));
  return (
    <BaseCalendar
      mode="single"
      required
      selected={chosen}
      onSelect={(day) => onChange(isoOf(day))}
      defaultMonth={chosen}
      startMonth={first}
      endMonth={last}
      disabled={[
        ...(first === undefined ? [] : [{ before: first }]),
        ...(last === undefined ? [] : [{ after: last }]),
      ]}
      weekStartsOn={WEEK[starts]}
      formatters={{
        formatCaption: heading,
        formatWeekdayName: named(format.weekdayNames('narrow')),
      }}
      labels={{
        labelPrevious: () => words.previousMonth,
        labelNext: () => words.nextMonth,
        labelGrid: heading,
        labelWeekday: named(format.weekdayNames('long')),
        labelDayButton: (day) => format.date(isoOf(day)),
      }}
    />
  );
}
