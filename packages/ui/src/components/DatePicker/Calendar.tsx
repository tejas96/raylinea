import { useT } from '@raylinea/i18n/react';
import { useState } from 'react';
import { Calendar as BaseCalendar } from '../../shadcn/calendar';
import { Select } from '../Select/Select';
import type { CalendarProps } from './DatePicker.types';
import { dayOf, isoOf } from './iso-day';
import { useMarketCalendar } from './use-market-calendar';

/** One month. The market says the week's first day, and names the months and the days. */
export function Calendar({ value, onChange, min, max, far = false }: CalendarProps) {
  const market = useMarketCalendar({ min, max });
  const chosen = dayOf(value);
  const [month, setMonth] = useState(() => chosen ?? new Date());
  return (
    <div className="flex flex-col gap-2">
      {far ? <Years {...{ month, setMonth, min, max }} /> : null}
      <BaseCalendar
        mode="single"
        required
        selected={chosen}
        onSelect={(day) => onChange(isoOf(day))}
        month={month}
        onMonthChange={setMonth}
        {...market}
      />
    </div>
  );
}

const YEARS_BACK = 5;
const YEARS_AHEAD = 30;

interface YearsProps extends Pick<CalendarProps, 'min' | 'max'> {
  readonly month: Date;
  readonly setMonth: (month: Date) => void;
}

function Years({ month, setMonth, min, max }: YearsProps) {
  const t = useT();
  const shown = month.getFullYear();
  const now = new Date().getFullYear();
  const first = dayOf(min)?.getFullYear() ?? Math.min(shown, now - YEARS_BACK);
  const last = dayOf(max)?.getFullYear() ?? Math.max(shown, now + YEARS_AHEAD);
  const years = Array.from({ length: last - first + 1 }, (_, index) => String(first + index));
  return (
    <Select
      ariaLabel={t('date.year')}
      density="functional"
      options={years}
      value={String(shown)}
      onChange={(year) => setMonth(new Date(Number(year), month.getMonth()))}
    />
  );
}
