const WEEK_DAYS = 7;
const DAY_MS = 86_400_000;
/** 1 January 1970 was a Thursday, the fourth day from Monday. */
const FIRST_DAY = 3;

interface WeekInfo {
  /** 1 is Monday. */
  readonly weekend: readonly number[];
}

/** The engine's own list of countries has it, by the old name of its call in some engines. */
function weekOf(country: string): WeekInfo {
  const locale = new Intl.Locale(`und-${country}`) as Intl.Locale & {
    getWeekInfo?(): WeekInfo;
    readonly weekInfo?: WeekInfo;
  };
  const week = locale.getWeekInfo?.() ?? locale.weekInfo;
  if (week === undefined) throw new Error('this engine does not know the weeks of countries');
  return week;
}

/** Whether work begins anew on this day (`YYYY-MM-DD`): Monday in most countries, Sunday in some. */
export function isFirstWorkday(day: string, country: string): boolean {
  const weekday = ((Date.parse(day) / DAY_MS + FIRST_DAY) % WEEK_DAYS) + 1;
  const free = weekOf(country).weekend;
  const before = weekday === 1 ? WEEK_DAYS : weekday - 1;
  return !free.includes(weekday) && free.includes(before);
}

/** The weekdays on which people work in a country; 0 is Sunday. */
export const workDaysOf = (country: string): readonly number[] => {
  const free = weekOf(country).weekend.map((day) => day % WEEK_DAYS);
  return [0, 1, 2, 3, 4, 5, 6].filter((day) => !free.includes(day));
};
