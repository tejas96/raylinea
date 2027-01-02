'use client';
import { useReader } from '@raylinea/i18n/react';
import { useFormat } from '@raylinea/ui';
import { useCallback, useMemo } from 'react';

const DAY_MS = 86_400_000;
const YEAR_DIGITS = 4;
const BARE_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Where the words stand: alone in a cell or a heading, or inside a sentence. */
type Place = 'alone' | 'inText';

/**
 * **The one way a day that is known is written**: Today, Yesterday, then "18 Dec", and the year only when
 * it is another one. `dayOf` takes a day or an instant. `momentOf` adds the hour while the day is near, and
 * `exactOf` always. `dateOf` is for a sentence with "on" or "by" in it: no today, which would not fit there.
 */
export function useMoment(): {
  readonly dayOf: (at: string, place?: Place) => string;
  readonly momentOf: (at: string, place?: Place) => string;
  readonly exactOf: (at: string) => string;
  readonly dateOf: (at: string) => string;
} {
  const { t, language } = useReader();
  const format = useFormat();
  const dateOf = useCallback(
    (at: string) => {
      const day = BARE_DAY.test(at) ? at : format.dayAt(at);
      const isThisYear =
        day.slice(0, YEAR_DIGITS) === format.dayAt(Date.now()).slice(0, YEAR_DIGITS);
      return isThisYear ? format.dayMonth(day) : format.date(day);
    },
    [format],
  );
  const read = useCallback(
    (at: string, place: Place = 'alone') => {
      const day = BARE_DAY.test(at) ? at : format.dayAt(at);
      const today = format.dayAt(Date.now());
      const days = Math.round((Date.parse(day) - Date.parse(today)) / DAY_MS);
      const near = new Map([
        [-1, t('moment.yesterday')],
        [0, t('moment.today')],
        [1, t('moment.tomorrow')],
      ]).get(days);
      if (near === undefined) return { isNear: false, said: dateOf(day) };
      const first = near.charAt(0).toLocaleUpperCase(language);
      return { isNear: true, said: place === 'alone' ? `${first}${near.slice(1)}` : near };
    },
    [t, language, format, dateOf],
  );
  return useMemo(() => {
    const withHour = (said: string, at: string) =>
      t('moment.at', { day: said, time: format.clockAt(at) });
    return {
      dayOf: (at, place) => read(at, place).said,
      momentOf: (at, place) => {
        const { isNear, said } = read(at, place);
        return isNear ? withHour(said, at) : said;
      },
      exactOf: (at) => withHour(read(at).said, at),
      dateOf,
    };
  }, [read, t, format, dateOf]);
}
