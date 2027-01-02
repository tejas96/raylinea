import { DAY_FIRST, type DatePatterns, type FormatPack } from './pack';

/** The ways to write a date that a company may choose where no pack of its country says it. */
export const DATE_FORMS = ['dayFirst', 'monthFirst', 'yearFirst'] as const;
export type DateForm = (typeof DATE_FORMS)[number];

const PATTERNS: Readonly<Record<DateForm, DatePatterns>> = {
  dayFirst: DAY_FIRST,
  monthFirst: {
    full: '{month} {day}, {year}',
    dayMonth: '{month} {day}',
    monthYear: '{month} {year}',
    long: '{month} {day}, {year}',
  },
  yearFirst: {
    full: '{year} {month} {day}',
    dayMonth: '{month} {day}',
    monthYear: '{year} {month}',
    long: '{year} {month} {day}',
  },
};

/** One that a newer release stored reads as the order that most of the world writes. */
export function datePatternsOf(form: string): DatePatterns {
  const known = DATE_FORMS.find((each) => each === form);
  return known === undefined ? DAY_FIRST : PATTERNS[known];
}

/** The same pack with its dates in another form, for a choice that shows what it does. */
export const inDateForm = (formats: FormatPack, form: DateForm): FormatPack => ({
  ...formats,
  datePatterns: datePatternsOf(form),
});
