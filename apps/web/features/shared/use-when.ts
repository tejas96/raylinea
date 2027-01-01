'use client';
import { useReader } from '@raylinea/i18n/react';
import { useCallback } from 'react';

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const STEPS = [
  { unit: 'day', ms: DAY_MS },
  { unit: 'hour', ms: HOUR_MS },
  { unit: 'minute', ms: MINUTE_MS },
] as const;

/**
 * How long ago something was, in the reader's words: "3 days ago". It needs no market, so the door can
 * say it too, where no company is known yet.
 */
export function useWhen(): (at: string) => string {
  const { language } = useReader();
  return useCallback(
    (at: string) => {
      const words = new Intl.RelativeTimeFormat(`${language}-u-nu-latn`, { numeric: 'auto' });
      const ago = Date.parse(at) - Date.now();
      const step = STEPS.find(({ ms }) => Math.abs(ago) >= ms);
      return step === undefined
        ? words.format(0, 'minute')
        : words.format(Math.trunc(ago / step.ms), step.unit);
    },
    [language],
  );
}
