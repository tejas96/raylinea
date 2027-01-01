import type { ISODate } from './DatePicker.types';

/** The day a Date falls on here, as "YYYY-MM-DD". */
export function isoOf(day: Date): ISODate {
  const two = (part: number) => String(part).padStart(2, '0');
  return `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;
}

/**
 * A day at its own midnight here, as the calendar takes it. Written out, a day is its `isoOf`: a
 * Date would be read in the company's zone, a day off on a device far from it.
 */
export function dayOf(value: ISODate | undefined): Date | undefined {
  if (value === undefined || value === '') return undefined;
  const day = new Date(`${value}T00:00:00`);
  return Number.isNaN(day.getTime()) ? undefined : day;
}
