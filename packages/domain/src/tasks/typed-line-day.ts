import type { DayWords } from '../format/day-words';
import { figureDateOf } from '../format/figure-date';
import type { FormatPack } from '../format/pack';
import type { createTimeFinder, FoundTime } from './typed-line-time';
import {
  isAtEdge,
  likeliest,
  type SmallWords,
  type Span,
  type Words,
  widened,
} from './typed-line-words';

/** A day in the line: where its words stand, without the small words round it. */
export interface FoundDay extends Span {
  readonly day: string;
  readonly isNear: boolean;
  /** Something else, if the place in the sentence does not say that it is a day. */
  readonly isDoubtful: boolean;
}

interface DayFinderInput {
  readonly pack: FormatPack;
  readonly today: string;
  readonly known: DayWords;
  readonly small: SmallWords;
  readonly times: ReturnType<typeof createTimeFinder>;
  /** The words that keep a day in the sentence, and those that only speak of one. */
  readonly keeps: (words: Words, span: Span) => Span | null;
  readonly isSpokenOf: (words: Words, span: Span) => Span | null;
}

/** What stands at one word, and where the next one is to be looked for. */
interface Step {
  readonly next: number;
  readonly day?: FoundDay;
  readonly unread?: string;
}

/** A day in words that starts here, the longest name first. */
function namedAt(known: DayWords, words: Words, from: number): Step | null {
  for (let to = Math.min(words.length, from + known.longest); to > from; to -= 1) {
    const named = known.names.get(words.slice(from, to).join(' '));
    if (named === undefined) continue;
    const { day, isNear } = named;
    return day === null
      ? { next: to }
      : { next: to, day: { from, to, day, isNear, isDoubtful: false } };
  }
  return null;
}

/** Finds the one day that a line means. */
export function createDayFinder({
  pack,
  today,
  known,
  small,
  times,
  keeps,
  isSpokenOf,
}: DayFinderInput) {
  const figureAt = (typed: Words, words: Words, from: number): Step | null => {
    const word = typed[from] ?? '';
    const figure = figureDateOf(pack, word, today);
    if (figure === null) return null;
    if (small.trails.has(words[from + 1] ?? '') && times.isTime(words, from)) return null;
    const next = from + 1;
    if (figure.kind === 'unread') return { next, unread: word };
    const isDoubtful = figure.kind === 'doubtful';
    return { next, day: { from, to: next, day: figure.day, isNear: false, isDoubtful } };
  };

  /** The days of a line, and the figures that look like one and are none. */
  const daysIn = (typed: Words, words: Words) => {
    const found: FoundDay[] = [];
    const unread: string[] = [];
    for (let from = 0; from < words.length; ) {
      const step: Step = figureAt(typed, words, from) ??
        namedAt(known, words, from) ?? { next: from + 1 };
      if (step.day !== undefined) found.push(step.day);
      if (step.unread !== undefined) unread.push(step.unread);
      from = step.next;
    }
    return { found, unread };
  };

  /** Whether the place in the sentence says that it is a day. */
  const isMeant = (words: Words, each: FoundDay): boolean => {
    if (isSpokenOf(words, each) !== null) return false;
    const span = widened(words, each, small);
    const isLed = span.from < each.from || span.to > each.to || times.near(words, span) !== null;
    return !each.isDoubtful || isLed || isAtEdge(words, span);
  };

  return {
    /** The day, and the first figure that looks like one and was not taken. */
    dayIn: (typed: Words, words: Words) => {
      const { found, unread } = daysIn(typed, words);
      const meant = found.filter((each) => isMeant(words, each));
      const passed = found.filter(
        (each) => !meant.includes(each) && !each.isNear && /\d/u.test(words[each.from] ?? ''),
      );
      const best = likeliest(
        meant.map((each) => ({ ...widened(words, each, small), found: each })),
        words.length,
      );
      const left = [...unread, ...passed.map(({ from, to }) => typed.slice(from, to).join(' '))];
      return { day: best?.found ?? null, unread: left[0] ?? null };
    },

    /** The words that go out of the sentence with a day; `null` when it needs them all. */
    cutOf: (words: Words, found: FoundDay, time: FoundTime | null): Span | null => {
      const kept = keeps(words, found);
      if (kept !== null) return found.isNear ? widened(words, kept, small) : null;
      const span = widened(words, found, small);
      const isLed = span.from < found.from || span.to > found.to;
      return found.isNear || isLed || isAtEdge(words, span) || time !== null ? span : null;
    },
  };
}
