const MONTHS = 12;
const CENTURY = 100;

/** A money year by the year it starts in, and as a number shows it: `2027`, or `26-27` across two years. */
export interface MoneyYear {
  readonly startYear: number;
  readonly label: string;
}

const twoDigits = (year: number) => String(year % CENTURY).padStart(2, '0');

/** The money year of a day, `YYYY-MM-DD`, in a market where it opens in `startMonth`. */
export function moneyYearOf(day: string, startMonth: number): MoneyYear {
  const [year = 0, month = 1] = day.split('-').map(Number);
  const startYear = month >= startMonth ? year : year - 1;
  const isOneYear = startMonth % MONTHS === 1;
  return {
    startYear,
    label: isOneYear ? String(startYear) : `${twoDigits(startYear)}-${twoDigits(startYear + 1)}`,
  };
}
