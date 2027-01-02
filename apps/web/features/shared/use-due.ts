'use client';
import { useT } from '@raylinea/i18n/react';
import { useFormat } from '@raylinea/ui';
import { useCallback } from 'react';

const DAY_MS = 86_400_000;
const WEEK_DAYS = 7;

interface Due {
  readonly said: string;
  readonly isLate: boolean;
  /** What is left to say under a heading that names the day already: the time, if it has one. */
  readonly rest: { readonly said: string; readonly isLate: boolean } | undefined;
}

/** When something is due, as people say it: "3 days late", "Today, 16:00", "Friday", "12 Jan". */
export function useDue(): (day: string, time: string | null) => Due {
  const t = useT();
  const format = useFormat();
  return useCallback(
    (day: string, time: string | null) => {
      const today = format.dayAt(Date.now());
      const days = Math.round((Date.parse(day) - Date.parse(today)) / DAY_MS);
      if (days < 0) {
        const late = { said: t('due.late', { days: -days }), isLate: true };
        return { ...late, rest: late };
      }
      const nameOf = () => {
        if (days === 0) return t('due.today');
        if (days === 1) return t('due.tomorrow');
        return days < WEEK_DAYS ? format.weekday(day) : format.dayMonth(day);
      };
      const said = nameOf();
      if (time === null) return { said, isLate: false, rest: undefined };
      const hour = format.time(time);
      return {
        said: t('due.at', { day: said, time: hour }),
        isLate: false,
        rest: { said: hour, isLate: false },
      };
    },
    [t, format],
  );
}
