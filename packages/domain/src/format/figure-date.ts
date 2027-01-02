import { asciiDigits } from './digits';
import { dayAfter } from './instant';
import { decimalMarkOf } from './number';
import type { FormatPack } from './pack';

/**
 * What a date in figures says. `sure`: nothing else it could be. `doubtful`: also a share, a range or a
 * name ("3/4", "24/7"), so its place in the sentence decides. `over`: a day that has passed. `none`: it
 * looks like a date, and the calendar has no such day.
 */
export type FigureDate =
  | { readonly kind: 'sure' | 'doubtful' | 'over'; readonly day: string }
  | { readonly kind: 'none' };

const NONE: FigureDate = { kind: 'none' };
const YEAR_FIRST = /^(\d{4})-(\d{1,2})-(\d{1,2})$/u;
const FIGURES = /^(\d{1,2})([/.-])(\d{1,2})(?:\2(?:(\d{4}|\d{2}))?)?$/u;
const CENTURY = 2000;
const MONTHS = 12;
const SIXTEENTHS = 16;

/** The order in which the market writes them is that of its own pattern. */
const isDayFirst = ({ datePatterns: { full } }: FormatPack) =>
  full.search(/\{(?:day|dd)\}/u) < full.search(/\{(?:month|mm)\}/u);

function written(year: number, month: number, day: number): string | null {
  const text = [String(year), String(month).padStart(2, '0'), String(day).padStart(2, '0')].join(
    '-',
  );
  // Of a month that has no such day, the code for dates makes the next one: 31 February is 3 March.
  return Number.isNaN(Date.parse(`${text}T00:00:00Z`)) || dayAfter(dayAfter(text, 1), -1) !== text
    ? null
    : text;
}

/** Without a year it is the next one that comes. */
function dayIn(today: string, month: number, day: number, year: string | undefined) {
  if (year !== undefined) {
    const full = Number(year) + (year.length === 2 ? CENTURY : 0);
    return written(full, month, day);
  }
  const now = Number(today.slice(0, 4));
  for (const each of [now, now + 1, now + 2, now + 3, now + 4]) {
    const found = written(each, month, day);
    if (found !== null && found >= today) return found;
  }
  return null;
}

interface Figures {
  /** Written with a nought in front, as nobody writes a share: "03/04". */
  readonly isPadded: boolean;
  readonly first: number;
  readonly second: number;
  readonly mark: string;
  readonly year: string | undefined;
}

/** "5.5 kW" where the point is the decimal mark, "9.30" as a time, "10-12 panels" as a range. */
function isNoDate(pack: FormatPack, { isPadded, first, second, mark, year }: Figures): boolean {
  if (year !== undefined) return false;
  if (mark === '.') return decimalMarkOf(pack) === '.' || second > MONTHS;
  return mark === '-' && first <= second && !isPadded;
}

/** The smaller figure first, as in a share ("1/2", "3/16") and in two sizes of one thing ("10/12 mm"). */
function isShareOrSizes({ isPadded, first, second, mark }: Figures): boolean {
  if (mark !== '/' || isPadded || first >= second) return false;
  return second <= MONTHS || (second === SIXTEENTHS && first % 2 === 1);
}

/** A share, two sizes, a range, or "always": only its place in the sentence makes it a day. */
function isDoubtful(figures: Figures): boolean {
  const { first, second, mark, year } = figures;
  if (year !== undefined) return false;
  return mark === '-' || isShareOrSizes(figures) || (first === 24 && second === 7);
}

const inTime = (day: string, today: string): FigureDate | null =>
  day < today ? { kind: 'over', day } : null;

/** `15/1`, `15.01.2027`, `1/15`, `2027-01-15`: in the order the company's market writes them. */
export function figureDateOf(pack: FormatPack, typed: string, today: string): FigureDate | null {
  const text = asciiDigits(typed).replace(/[,;:!?)]+$/u, '');
  const iso = YEAR_FIRST.exec(text);
  if (iso !== null) {
    const day = written(Number(iso[1]), Number(iso[2]), Number(iso[3]));
    return day === null ? NONE : (inTime(day, today) ?? { kind: 'sure', day });
  }
  const figures = FIGURES.exec(text);
  if (figures === null) return null;
  const [, one = '', mark = '', two = '', year] = figures;
  const [first, second] = [Number(one), Number(two)];
  const isPadded = one.startsWith('0') || two.startsWith('0');
  const read: Figures = { isPadded, first, second, mark, year };
  if (isNoDate(pack, read)) return null;
  const [day, month] = isDayFirst(pack) ? [first, second] : [second, first];
  const found = dayIn(today, month, day, year);
  if (found === null) return NONE;
  return inTime(found, today) ?? { kind: isDoubtful(read) ? 'doubtful' : 'sure', day: found };
}
