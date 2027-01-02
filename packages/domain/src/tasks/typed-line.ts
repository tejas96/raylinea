import { dayWords } from '../format/day-words';
import { asciiDigits } from '../format/digits';
import { dayAfter } from '../format/instant';
import type { UiLanguage } from '../format/languages';
import type { FormatPack } from '../format/pack';
import { createDayFinder, type FoundDay, type UnreadDay } from './typed-line-day';
import { createTimeFinder, type FoundTime } from './typed-line-time';
import { besides, likeliest, type Span, type Words, widened } from './typed-line-words';

/** One typed line as a to-do: what is to be done, and the day and the time that were said in it. */
export interface TypedTask {
  readonly title: string;
  readonly dueOn: string | null;
  readonly dueTime: string | null;
  readonly unread: UnreadDay | null;
  /** The line ends with the day or the time: what stands behind them is said for itself. */
  readonly isDayLast: boolean;
}

const MARKS = /[.,;:!?]+$/u;

const isApart = (one: Span, other: Span) => one.to <= other.from || one.from >= other.to;

/**
 * Reads typed lines for one day of one company; `now` is its clock as `HH:mm`. The words are those of the
 * reader's language and of every language of the market: people type both into one line.
 */
export function createLineReader(
  pack: FormatPack,
  language: UiLanguage,
  today: string,
): (line: string, now: string) => TypedTask {
  const plain = (word: string) => asciiDigits(word).toLocaleLowerCase(language).replace(MARKS, '');
  const known = dayWords([language, ...pack.languages], today, plain);
  const { before, after, keep, about } = known.small;
  const small = { leads: new Set(before.map(plain)), trails: new Set(after.map(plain)) };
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
      return { title: typed.join(' '), dueOn: null, dueTime: null, unread, isDayLast: false };
    }
    return {
      title: isCut(0) ? title.charAt(0).toLocaleUpperCase(language) + title.slice(1) : title,
      dueOn,
      dueTime: time?.time ?? null,
      unread: day === null ? unread : null,
      isDayLast: isCut(typed.length - 1),
    };
  };
}
