import { dayAfter, monthsAfter, weekdayOf } from '../format/instant';
import type { LegalTime, PrivacyPack, RequestTimes } from './pack';

/** What a person can ask about their own data. */
export const DATA_REQUESTS = ['see', 'correct', 'delete', 'stopAdverts', 'take'] as const;
export type DataRequest = (typeof DATA_REQUESTS)[number];

const WEEKEND: readonly number[] = [0, 6];
const isWorkday = (day: string) => !WEEKEND.includes(weekdayOf(day));

/** The last day of a time that starts on `from`. */
export function lastDayOf(from: string, time: LegalTime): string {
  if (time.unit === 'months') return monthsAfter(from, time.count);
  if (time.unit === 'days') return dayAfter(from, time.count);
  let day = from;
  for (let left = time.count; left > 0; ) {
    day = dayAfter(day, 1);
    if (isWorkday(day)) left -= 1;
  }
  return day;
}

/** The times where the person lives: a region's own law wins. */
export const requestTimesIn = (pack: PrivacyPack, region: string | null): RequestTimes =>
  pack.requestsByRegion[region ?? ''] ?? pack.requests;

/** The days until which a question has to be confirmed and answered. */
export function requestClocks(
  pack: PrivacyPack,
  region: string | null,
  askedOn: string,
): { readonly confirmBy: string | null; readonly answerBy: string | null } {
  const { confirm, answer } = requestTimesIn(pack, region);
  return {
    confirmBy: confirm === null ? null : lastDayOf(askedOn, confirm),
    answerBy: answer === null ? null : lastDayOf(askedOn, answer),
  };
}

/** The months a company may choose to keep a person who did not buy, or why it may not. */
export const mayKeepMonths = (pack: PrivacyPack, months: number): boolean =>
  months >= 1 && months <= (pack.leadKeep.most ?? MOST_MONTHS);
const MOST_MONTHS = 120;
/** What a company is offered to choose from. */
export const KEEP_TIMES = [6, 12, 24, 36] as const;

/** The day before which the last word was, when somebody is due to be cleared on `today`. */
export const clearedBefore = (today: string, months: number): string => monthsAfter(today, -months);

/**
 * The last day on which a person is told that the company keeps their data, when it came on `from`; `null`
 * where no law asks for it yet.
 */
export function informUntil({ notice }: PrivacyPack, from: string, today: string): string | null {
  if (!notice.isNeeded || (notice.since !== null && notice.since > today)) return null;
  return notice.within === null ? from : lastDayOf(from, notice.within);
}

/** So that a word about old leads comes early enough to do something. */
const CLEARING_AHEAD_DAYS = 30;
/** The day on which those go of whom the company was told on a day. */
export const clearingDay = (told: string): string => dayAfter(told, CLEARING_AHEAD_DAYS);
