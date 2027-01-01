import { useState } from 'react';
import { useWindowStep } from '../../primitives/use-window-step';
import { Calendar as BaseCalendar } from '../../shadcn/calendar';
import type { CalendarProps, DateRange, ISODate } from './DatePicker.types';
import { dayOf, isoOf } from './iso-day';
import { useMarketCalendar } from './use-market-calendar';

interface RangeCalendarProps extends Pick<CalendarProps, 'words' | 'min' | 'max'> {
  value: DateRange | null;
  /** The end that was pressed first, until the other one is. */
  first: ISODate | null;
  onPick: (day: ISODate) => void;
}

/** Written as days are, the earlier of two is the smaller. */
export const between = (one: ISODate, other: ISODate): DateRange =>
  one <= other ? { from: one, to: other } : { from: other, to: one };

/**
 * Two months where the window has the room, else one. With one end in hand, the band runs to the day
 * under the pointer or the keyboard, so the range is seen before it is chosen.
 */
export function RangeCalendar({ words, min, max, value, first, onPick }: RangeCalendarProps) {
  const market = useMarketCalendar({ words, min, max });
  const wide = useWindowStep('--bp-tablet') === true;
  const [over, setOver] = useState<ISODate | null>(null);
  const shown = first === null ? value : between(first, over ?? first);
  const reach = (day: Date, modifiers: { disabled?: boolean }) => {
    if (modifiers.disabled !== true) setOver(isoOf(day));
  };
  const range = { from: dayOf(shown?.from), to: dayOf(shown?.to) };
  return (
    <BaseCalendar
      mode="range"
      selected={range}
      band={shown !== null && shown.from !== shown.to}
      onSelect={(_, day) => {
        setOver(null);
        onPick(isoOf(day));
      }}
      onDayMouseEnter={reach}
      onDayFocus={reach}
      defaultMonth={range.from}
      numberOfMonths={wide ? 2 : 1}
      {...market}
    />
  );
}
