import { dayWords } from '../format/day-words';
import { asciiDigits } from '../format/digits';
import { dayAfter } from '../format/instant';
import type { UiLanguage } from '../format/languages';
import type { FormatPack } from '../format/pack';
import { createDayFinder, type FoundDay } from './typed-line-day';
import { createTimeFinder, type FoundTime } from './typed-line-time';
import { besides, likeliest, type Span, type Words, widened } from './typed-line-words';

/** The small words of the reader's language round a day and a time. */
export interface LineWords {
  readonly language: UiLanguage;
  /** They lead to a day and go with it: "on Friday", "um 10 Uhr". */
  readonly before: readonly string[];
  /** They follow it and go with it: "10 Uhr", "कल तक". */
  readonly after: readonly string[];
  /** With `*` for the day: it is the day, and the sentence needs the words: "the crew for *". */
  readonly keep: readonly string[];
  /** With `*`: a day that is only spoken of: "the invoice of *". */
  readonly about: readonly string[];
}

/** One typed line as a to-do: what is to be done, and the day and the time that were said in it. */
export interface TypedTask {
  readonly title: string;
  readonly dueOn: string | null;
  readonly dueTime: string | null;
  /** A figure that looks like a date and was not taken as the day. */
  readonly unread: string | null;
}

const MARKS = /[.,;:!?]+$/u;

const isApart = (one: Span, other: Span) => one.to <= other.from || one.from >= other.to;

/** Reads typed lines for one day of one company; `now` is its clock as `HH:mm`. */
export function createLineReader(
  pack: FormatPack,
  { language, before, after, keep, about }: LineWords,
  today: string,
): (line: string, now: string) => TypedTask {
  const plain = (word: string) => asciiDigits(word).toLocaleLowerCase(language).replace(MARKS, '');
  const known = dayWords([language, ...pack.languages], today, plain);
  const small = {
    leads: new Set(before.map(plain)),
    trails: new Set([...after, ...known.after].map(plain)),
  };
  const times = createTimeFinder(pack, { ...small, known });
  const days = createDayFinder({
    pack,
    today,
    known,
    small,
    times,
    keeps: besides(keep, plain),
    isSpokenOf: besides(about, plain),
  });

  /** The time beside the day, or the likeliest one anywhere else in the line. */
  const timeIn = (words: Words, day: FoundDay | null) => {
    const near = day === null ? null : times.near(words, widened(words, day, small));
    const others = () => times.all(words).filter((each) => day === null || isApart(each, day));
    return { near, time: near ?? likeliest(others(), words.length) };
  };

  /** A time alone is the next time the clock shows it; beside a figure that was not read, it is no day. */
  const dayOf = (time: FoundTime | null, now: string, isUnread: boolean): string | null => {
    if (time === null || isUnread) return null;
    return time.time > now ? today : dayAfter(today, 1);
  };

  return (line, now) => {
    const typed = line.trim().split(/\s+/u);
    const words = typed.map(plain);
    const { day, unread } = days.dayIn(typed, words);
    const { near, time } = timeIn(words, day);
    const cuts = [
      day === null ? null : days.cutOf(words, day, near),
      time === null ? null : widened(words, time, small),
    ];
    const isCut = (at: number) => cuts.some((cut) => cut !== null && at >= cut.from && at < cut.to);
    const title = typed.filter((_, at) => !isCut(at)).join(' ');
    const dueOn = day?.day ?? dayOf(time, now, unread !== null);
    if (title === '' || dueOn === null) {
      return { title: typed.join(' '), dueOn: null, dueTime: null, unread };
    }
    return {
      title: isCut(0) ? title.charAt(0).toLocaleUpperCase(language) + title.slice(1) : title,
      dueOn,
      dueTime: time?.time ?? null,
      unread: day === null ? unread : null,
    };
  };
}
