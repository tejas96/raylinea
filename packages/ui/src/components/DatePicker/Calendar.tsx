import { Calendar as BaseCalendar } from '../../shadcn/calendar';
import type { CalendarProps } from './DatePicker.types';
import { dayOf, isoOf } from './iso-day';
import { useMarketCalendar } from './use-market-calendar';

/** One month. The market says the week's first day, and names the months and the days. */
export function Calendar({ words, value, onChange, min, max }: CalendarProps) {
  const market = useMarketCalendar({ words, min, max });
  const chosen = dayOf(value);
  return (
    <BaseCalendar
      mode="single"
      required
      selected={chosen}
      onSelect={(day) => onChange(isoOf(day))}
      defaultMonth={chosen}
      {...market}
    />
  );
}
