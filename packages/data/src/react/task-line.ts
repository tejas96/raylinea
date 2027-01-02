'use client';
import { MAX_PAGE_LIMIT } from '@raylinea/contracts';
import {
  createLineReader,
  dayAt,
  type LinePerson,
  lastWordOf,
  namedInLine,
  personAsked,
  type TypedTask,
  timeAt,
  type UiLanguage,
  whoWords,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { useCompanyPack } from './market';
import { useColleagues } from './team';

// Apart from the other to-do hooks: what reads a sentence is heavy, and most pages have no such line.
const NOBODY: readonly LinePerson[] = [];

export interface ReadLine extends TypedTask {
  /** A colleague whom the line gives it to. */
  readonly person: LinePerson | null;
  /** Colleagues whom it may mean: a press says so. */
  readonly offered: readonly LinePerson[];
}

interface LineChoice {
  /** Whether the person can give a to-do to somebody; else a name is a word like any other. */
  readonly mayGive: boolean;
  /** Who was pressed: `null` is oneself, and `undefined` while the words decide. */
  readonly pressedId: string | null | undefined;
}

/** Reads one typed line into a to-do: "Call Ravi tomorrow at 4 for Priya". */
export function useTaskLine(
  line: string,
  language: UiLanguage,
  { mayGive, pressedId }: LineChoice,
): ReadLine {
  const pack = useCompanyPack();
  const formats = pack.kind === 'ready' ? pack.value.formats : null;
  const now = Date.now();
  const today = formats === null ? null : dayAt(formats, now);
  const isTyped = line.trim() !== '';
  // A year of day names is made once a day, not with every key, and not before somebody types.
  const reader = useMemo(
    () =>
      isTyped && formats !== null && today !== null
        ? createLineReader(formats, language, today)
        : null,
    [isTyped, formats, today, language],
  );
  const patterns = useMemo(
    () => (formats === null ? [] : whoWords(formats, language)),
    [formats, language],
  );
  const read = (words: string): TypedTask =>
    reader === null || formats === null
      ? { title: words.trim(), dueOn: null, dueTime: null, unread: null, isDayLast: false }
      : reader(words, timeAt(formats, now));
  const people = useLinePeople(line, patterns, mayGive);
  const { person, offered, rest } = namedInLine(line, patterns, people, (words) => {
    return read(words).isDayLast;
  });
  const named = person === null ? offered : [person];
  // Who was pressed away, or never pressed, stays a word of the sentence.
  const isOut =
    pressedId === undefined ? person !== null : named.some(({ id }) => id === pressedId);
  return { ...read(isOut ? rest : line), person, offered };
}

/** Who can be named in a line: the first page of the team, and of a larger one whoever the line asks for. */
function useLinePeople(
  line: string,
  patterns: readonly string[],
  mayGive: boolean,
): readonly LinePerson[] {
  const all = useColleagues('', 'task', { enabled: mayGive && line.trim() !== '' });
  const first = all.kind === 'ready' ? all.value : NOBODY;
  const isMore = mayGive && first.length === MAX_PAGE_LIMIT;
  const asked = isMore ? personAsked(line, patterns) || lastWordOf(line) : '';
  const found = useColleagues(asked, 'task', { enabled: asked !== '' });
  if (!mayGive) return NOBODY;
  return found.kind === 'ready' && asked !== '' ? found.value : first;
}
