import { dayNames, dayParts } from '../format/day-words';
import { asciiDigits } from '../format/digits';
import { dayAfter } from '../format/instant';
import type { FormatPack } from '../format/pack';
import { timesFor } from '../format/typed-time';

/** What stands beside a day or a time in a sentence and goes with it: "on Friday", "10 Uhr", "कल तक". */
export interface LineWords {
  readonly language: string;
  readonly before: readonly string[];
  readonly after: readonly string[];
}

/** The company's day and clock at the moment of typing. */
export interface LineMoment {
  readonly today: string;
  /** `HH:mm`. */
  readonly time: string;
}

/** One typed line as a to-do: what is to be done, and the day and the time that were said in it. */
export interface TypedTask {
  readonly title: string;
  readonly dueOn: string | null;
  readonly dueTime: string | null;
}

/** Words of the line, from the first to the one before `to`, and what they say. */
interface Said {
  readonly from: number;
  readonly to: number;
  readonly day: string | null;
  readonly time: string | null;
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

/** The place in the line that most likely says when: its end, then its start, then the last one inside. */
function likeliest(said: readonly Said[], length: number): Said | null {
  const rank = ({ from, to }: Said) => (to === length ? 2 : Number(from === 0));
  return said.reduce<Said | null>(
    (best, each) => (best === null || rank(each) >= rank(best) ? each : best),
    null,
  );
}

/** Reads typed lines in one language, for one company's day. */
export function createLineReader(
  pack: FormatPack,
  { language, before, after }: LineWords,
  { today, time: now }: LineMoment,
): (line: string) => TypedTask {
  const plain = (word: string) =>
    asciiDigits(word)
      .toLocaleLowerCase(language)
      .replace(/[.,;:!?]+$/u, '');
  const names = dayNames(language, today, plain);
  const longest = Math.max(...[...names.keys()].map((name) => name.split(' ').length));
  const parts = dayParts(language, plain);
  const small = new Set(before.map(plain));
  const leads = new Set([...small, ...parts.keys()]);
  const trails = new Set(after.map(plain));

  /** The time with the part of the day beside it: "शाम 5 बजे", "5 Uhr nachmittags". */
  const withPart = (
    words: readonly string[],
    said: Said & { time: string },
    typed: string,
  ): Said => {
    let end = said.to;
    while (trails.has(words[end] ?? '')) end += 1;
    const after = parts.get(words[end] ?? '');
    let ahead = said.from - 1;
    while (small.has(words[ahead] ?? '')) ahead -= 1;
    const time = meantTime(said.time, typed, after ?? parts.get(words[ahead] ?? ''));
    return { ...said, to: after === undefined ? said.to : end + 1, time };
  };

  /**
   * The time that starts at a word. A bare number is one before a word like "Uhr", and behind a day only
   * where "at" leads to it or the line ends: in "tomorrow 10 panels" it counts panels.
   */
  const timeAt = (
    words: readonly string[],
    from: number,
    behind: 'led' | 'day' | 'nothing',
  ): Said | null => {
    for (let count = TIME_WORDS; count > 0; count -= 1) {
      const to = from + count;
      if (to > words.length) continue;
      const typed = words.slice(from, to).join(' ');
      const isPlainly = /\d:\d|\d\s?[ap]\.?m?$/u.test(typed) || trails.has(words[to] ?? '');
      if (!isPlainly && behind !== 'led' && !(behind === 'day' && to === words.length)) continue;
      const [time] = timesFor(pack, typed, ALL_DAY);
      if (time !== undefined) return withPart(words, { from, to, day: null, time }, typed);
    }
    return null;
  };

  /** The small words on both sides go too, or the title ends in "on". */
  const widened = (words: readonly string[], said: Said): Said => {
    let { from, to } = said;
    while (from > 0 && leads.has(words[from - 1] ?? '')) from -= 1;
    while (to < words.length && trails.has(words[to] ?? '')) to += 1;
    return { ...said, from, to };
  };

  /** "10:30 tomorrow": the time that ends where the day begins. */
  const timeAhead = (words: readonly string[], to: number): Said | null => {
    for (let from = Math.max(0, to - TIME_WORDS); from < to; from += 1) {
      const ahead = timeAt(words.slice(0, to), from, 'nothing');
      if (ahead?.to === to) return ahead;
    }
    return null;
  };

  const withTime = (words: readonly string[], said: Said): Said => {
    const day = widened(words, said);
    let next = day.to;
    while (leads.has(words[next] ?? '')) next += 1;
    const behind = timeAt(words, next, next > day.to ? 'led' : 'day');
    if (behind !== null) return widened(words, { ...day, to: behind.to, time: behind.time });
    const ahead = timeAhead(words, day.from);
    return ahead === null ? day : widened(words, { ...day, from: ahead.from, time: ahead.time });
  };

  const daysIn = (words: readonly string[]): readonly Said[] => {
    const found: Said[] = [];
    for (let from = 0; from < words.length; from += 1) {
      for (let to = Math.min(words.length, from + longest); to > from; to -= 1) {
        const day = names.get(words.slice(from, to).join(' '));
        if (day === undefined) continue;
        found.push(withTime(words, { from, to, day, time: null }));
        break;
      }
    }
    return found;
  };

  const timesIn = (words: readonly string[]): readonly Said[] =>
    words.flatMap((_, from) => {
      const said = timeAt(words, from, 'nothing');
      return said === null ? [] : [widened(words, said)];
    });

  /** The day and the time of a line, and the words that said them. */
  const whenIn = (words: readonly string[]): { said: readonly Said[]; day: string | null } => {
    const day = likeliest(daysIn(words), words.length);
    if (day?.time != null) return { said: [day], day: day.day };
    const time = likeliest(
      timesIn(words).filter(({ from, to }) => day === null || to <= day.from || from >= day.to),
      words.length,
    );
    if (day !== null) return { said: time === null ? [day] : [day, time], day: day.day };
    if (time === null) return { said: [], day: null };
    // A time alone is the next time the clock shows it.
    return { said: [time], day: (time.time ?? '') > now ? today : dayAfter(today, 1) };
  };

  return (line) => {
    const typed = line.trim().split(/\s+/u);
    const { said, day } = whenIn(typed.map(plain));
    const title = typed.filter((_, at) => !said.some(({ from, to }) => at >= from && at < to));
    if (title.length === 0) return { title: typed.join(' '), dueOn: null, dueTime: null };
    const time = said.find((each) => each.time !== null)?.time ?? null;
    return { title: title.join(' '), dueOn: day, dueTime: time };
  };
}
