import type { DayWords } from '../format/day-words';
import type { FormatPack } from '../format/pack';
import { timesFor } from '../format/typed-time';

/** A time in the line, and the words that said it. */
export interface FoundTime {
  readonly from: number;
  readonly to: number;
  /** `HH:mm`. */
  readonly time: string;
}

interface Around {
  readonly leads: ReadonlySet<string>;
  readonly trails: ReadonlySet<string>;
  readonly known: DayWords;
}

const DAY_HOURS = 24;
const ALL_DAY = { step: 60, from: '00:00', to: '23:59' } as const;
/** Two words at most: `5 pm`. */
const TIME_WORDS = 2;

/** The hour that is meant on a dial of twelve: "शाम 5" is 17:00, and so is a bare "5", as people work by day. */
function meantTime(time: string, typed: string, part: ReadonlySet<number> | undefined): string {
  const hour = Number(time.slice(0, 2));
  const other = (hour + DAY_HOURS / 2) % DAY_HOURS;
  const isOther =
    part === undefined
      ? /^[1-6]$/u.test(typed) && hour < other
      : !part.has(hour) && part.has(other);
  return isOther ? `${String(other).padStart(2, '0')}${time.slice(2)}` : time;
}

const firstAfter = (
  words: readonly string[],
  from: number,
  isPassed: (word: string) => boolean,
) => {
  let at = from;
  while (isPassed(words[at] ?? '')) at += 1;
  return at;
};
const lastBefore = (
  words: readonly string[],
  from: number,
  isPassed: (word: string) => boolean,
) => {
  let at = from;
  while (isPassed(words[at] ?? '')) at -= 1;
  return at;
};

/** Finds the times in a line whose words are plain already. */
export function createTimeFinder(pack: FormatPack, { leads, trails, known }: Around) {
  const { parts } = known;
  const between = new Set(known.between);

  /** The time with the part of the day beside it: "शाम 5 बजे", "5 Uhr nachmittags", "9 in the evening". */
  const withPart = (words: readonly string[], found: FoundTime, typed: string): FoundTime => {
    const end = firstAfter(words, found.to, (word) => trails.has(word) || between.has(word));
    const behind = parts.get(words[end] ?? '');
    const ahead = lastBefore(words, found.from - 1, (word) => leads.has(word));
    const before = parts.get(words[ahead] ?? '');
    return {
      from: behind === undefined && before !== undefined ? ahead : found.from,
      to: behind === undefined ? found.to : end + 1,
      time: meantTime(found.time, typed, behind ?? before),
    };
  };

  /** "9 in the evening": the words between say that the figure is an hour. */
  const hasPartBehind = (words: readonly string[], to: number): boolean => {
    const end = firstAfter(words, to, (word) => between.has(word));
    return end > to && parts.has(words[end] ?? '');
  };

  /** Whether the words say by themselves that they are a time. */
  const isPlainly = (words: readonly string[], typed: string, to: number): boolean =>
    /\d:\d|\d\s?[ap]\.?m?$/u.test(typed) || trails.has(words[to] ?? '') || hasPartBehind(words, to);

  /**
   * The time that starts at a word. A bare number is one before a word like "Uhr", and behind a day only
   * where "at" leads to it or the line ends: in "tomorrow 10 panels" it counts panels.
   */
  const timeAt = (
    words: readonly string[],
    from: number,
    behind: 'led' | 'day' | 'nothing',
  ): FoundTime | null => {
    for (let to = Math.min(from + TIME_WORDS, words.length); to > from; to -= 1) {
      const typed = words.slice(from, to).join(' ');
      const isLed = behind === 'led' || (behind === 'day' && to === words.length);
      if (!isLed && !isPlainly(words, typed, to)) continue;
      const [time] = timesFor(pack, typed, ALL_DAY);
      if (time !== undefined) return withPart(words, { from, to, time }, typed);
    }
    return null;
  };

  return {
    isTime: (words: readonly string[], from: number) =>
      timesFor(pack, words[from] ?? '', ALL_DAY).length > 0,

    all: (words: readonly string[]): readonly FoundTime[] =>
      words.flatMap((_, from) => {
        // "at 5" that ends the line is the time; "at 5 sites" is not.
        const isLed = leads.has(words[from - 1] ?? '');
        return timeAt(words, from, isLed ? 'day' : 'nothing') ?? [];
      }),

    /** The time right behind a day, or the one that ends where the day begins: "10:30 tomorrow". */
    near: (
      words: readonly string[],
      day: { readonly from: number; readonly to: number },
    ): FoundTime | null => {
      const next = firstAfter(words, day.to, (word) => leads.has(word) || parts.has(word));
      const isLed = next > day.to && leads.has(words[next - 1] ?? '');
      const behind = timeAt(words, next, isLed ? 'led' : 'day');
      if (behind !== null) return behind;
      for (let from = Math.max(0, day.from - TIME_WORDS); from < day.from; from += 1) {
        const ahead = timeAt(words.slice(0, day.from), from, 'nothing');
        if (ahead?.to === day.from) return ahead;
      }
      return null;
    },
  };
}
