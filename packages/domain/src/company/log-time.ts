import type { LogTime } from './pack';

const MONTHS = 12;
const MONTH_LENGTH = 7;

/** `2026-03-31` and 13 is `2025-02`: the month as a number of months, and back. */
function monthBefore(day: string, months: number): { year: number; month: number } {
  const [year = 0, month = 1] = day.slice(0, MONTH_LENGTH).split('-').map(Number);
  const whole = year * MONTHS + (month - 1) - months;
  return { year: Math.floor(whole / MONTHS), month: (whole % MONTHS) + 1 };
}

const firstOf = (year: number, month: number) =>
  `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`;

/**
 * The first day whose lines about money and papers must still be there `today`. Counted in whole months
 * and to the careful side: a line goes some days late and never one early.
 */
export function provenFrom(rule: LogTime, today: string, moneyYearStartMonth: number): string {
  const { year, month } = monthBefore(today, rule.months + rule.delayMonths);
  if (rule.from === 'event') return firstOf(year, month);
  const opens = rule.from === 'calendarYear' ? 1 : moneyYearStartMonth;
  return firstOf(month >= opens ? year : year - 1, opens);
}
