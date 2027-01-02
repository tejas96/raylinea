import { dayAfter } from '../format/instant';
import { moneyYearOf } from './money-year';

export const LOG_SPANS = [
  'today',
  'last7Days',
  'last30Days',
  'thisMonth',
  'lastMonth',
  'moneyYear',
] as const;
export type LogSpan = (typeof LOG_SPANS)[number];

/** How many lines a page of the log can hold. */
export const LOG_PAGE_SIZES = [25, 50, 100] as const;

const MONTH_AT = 'yyyy-mm'.length;
const WEEK_DAYS = 7;
const MONTH_DAYS = 30;

const twoDigits = (figure: number) => String(figure).padStart(2, '0');
const firstOf = (day: string) => `${day.slice(0, MONTH_AT)}-01`;

/** The days that a log is asked for most, up to today: `today` and the results are `YYYY-MM-DD`. */
export function logSpans(
  today: string,
  moneyYearStartMonth: number,
): readonly { readonly key: LogSpan; readonly from: string; readonly to: string }[] {
  const lastOfBefore = dayAfter(firstOf(today), -1);
  const { startYear } = moneyYearOf(today, moneyYearStartMonth);
  return [
    { key: 'today', from: today, to: today },
    { key: 'last7Days', from: dayAfter(today, 1 - WEEK_DAYS), to: today },
    { key: 'last30Days', from: dayAfter(today, 1 - MONTH_DAYS), to: today },
    { key: 'thisMonth', from: firstOf(today), to: today },
    { key: 'lastMonth', from: firstOf(lastOfBefore), to: lastOfBefore },
    { key: 'moneyYear', from: `${startYear}-${twoDigits(moneyYearStartMonth)}-01`, to: today },
  ];
}
