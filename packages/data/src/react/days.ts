'use client';
import { dayAfter, dayAt, instantOf, minutesOf, timeAt } from '@raylinea/domain';
import { useMemo } from 'react';
import { useCompanyPack } from './market';

/** The company's own calendar and clock, whatever zone the reader sits in. */
export interface CompanyDays {
  readonly today: string;
  /** What its clock shows now, as `HH:mm`. */
  readonly clock: () => string;
  /** So many days from today. */
  readonly after: (days: number) => string;
  /** The instant at which the company's clock shows a day and a time. */
  readonly instantOf: (day: string, time: string) => string;
}

export function useCompanyDays(): CompanyDays | null {
  const pack = useCompanyPack();
  const formats = pack.kind === 'ready' ? pack.value.formats : null;
  const today = formats === null ? null : dayAt(formats, Date.now());
  return useMemo(
    () =>
      formats === null || today === null
        ? null
        : {
            today,
            clock: () => timeAt(formats, Date.now()),
            after: (days) => dayAfter(today, days),
            instantOf: (day, time) =>
              new Date(instantOf(formats, day, minutesOf(time))).toISOString(),
          },
    [formats, today],
  );
}
