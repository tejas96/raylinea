import type { Line, PreparedWords } from '../src/prepared';
import { lost, misfits, prepared, type Values, valuesOf } from './message';
import { hashOf, type Lines, type WordFile } from './word-files';

/** A word only the phone app shows, where it needs others or shorter ones: `projects.open@phone`. */
const PHONE = '@phone';
export const isPhone = (name: string) => name.endsWith(PHONE);
/** A market's label: its English is the pack's, so no file holds it in English. */
const isMarket = (name: string) => name.startsWith('market.');

/** Names a screen may ask for: no phone line, and no market label, which `marketWords` reads. */
export const askable = (english: Lines) =>
  Object.keys(english).filter((name) => !isPhone(name) && !isMarket(name));

export interface Prepared {
  readonly words: PreparedWords;
  /** Real mistakes. They stop a build. */
  readonly mistakes: readonly string[];
  readonly missing: readonly string[];
  /** Made from an English that has changed since. */
  readonly old: readonly string[];
  /** For a word that is gone. */
  readonly unused: readonly string[];
}

/** The English a line is made from: a phone line may come before the English has one of its own. */
export const sourceOf = (english: Lines, name: string): string | undefined =>
  english[name] ?? english[name.replace(PHONE, '')];

function valuesOrMistake(text: string): Values | string {
  try {
    return valuesOf(text);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

/**
 * The line's own mistake, or `null`: it cannot be read, asks for what its English does not give, or lost
 * what its English shows. A phone line may be shorter, so it may leave a value out.
 */
function mistakeIn(name: string, text: string, source: string): string | null {
  const own = valuesOrMistake(text);
  if (typeof own === 'string') return own;
  const gone = isPhone(name) ? [] : lost(source, text);
  return [...misfits(valuesOf(source), own), ...gone].join(', ') || null;
}

interface Read {
  readonly name: string;
  readonly state: 'good' | 'old' | 'wrong' | 'unused' | 'empty';
  /** What the app shows, or `null` where the English stands in. */
  readonly line: Line | null;
  readonly mistake: string | null;
}

function readLine(english: Lines, file: WordFile, name: string, dir: 'ltr' | 'rtl'): Read {
  const text = file.words[name] ?? '';
  const source = sourceOf(english, name);
  if (source === undefined) return { name, state: 'unused', line: null, mistake: null };
  if (text.trim() === '') return { name, state: 'empty', line: null, mistake: null };
  const mistake = mistakeIn(name, text, source);
  const line = mistake === null ? prepared(text, valuesOf(source), dir) : null;
  const made = file.from[name] ?? hashOf(source);
  if (made !== hashOf(source)) return { name, state: 'old', line, mistake };
  return { name, state: mistake === null ? 'good' : 'wrong', line, mistake };
}

/**
 * One language made ready. A missing line is English, marked. An old line still shows, unless the values
 * of its English changed under it. So only a mistake in a line made from the English of NOW stops a build.
 */
export function prepare(english: Lines, file: WordFile, dir: 'ltr' | 'rtl'): Prepared {
  const read = Object.keys(file.words).map((name) => readLine(english, file, name, dir));
  const named = (state: Read['state']) =>
    read.filter((each) => each.state === state).map(({ name }) => name);
  const shown = new Map(
    read.flatMap(({ name, line }) =>
      line === null || isPhone(name) ? [] : [[name, line] as const],
    ),
  );
  const own = [...shown].filter(([name]) => isMarket(name));
  const asked = askable(english).map((name) => {
    const text = english[name] ?? '';
    return [name, shown.get(name) ?? { en: prepared(text, valuesOf(text), 'ltr') }] as const;
  });
  const old = named('old');
  return {
    words: Object.fromEntries([...asked, ...own]),
    mistakes: read
      .filter(({ state }) => state === 'wrong')
      .map(({ name, mistake }) => `${name}: ${mistake}`),
    missing: Object.keys(english).filter(
      (name) => !old.includes(name) && !read.some((each) => each.name === name && each.line),
    ),
    old,
    unused: named('unused'),
  };
}

/**
 * A kind of a language: its file holds only the lines that differ, and what the app loads is whole. The
 * English is never missing in it, because what it does not say, the language under it says.
 */
export function preparedOver(under: Prepared, own: Prepared, file: WordFile): Prepared {
  const said = Object.entries(own.words).filter(([name]) => file.words[name] !== undefined);
  return { ...own, words: { ...under.words, ...Object.fromEntries(said) }, missing: [] };
}

/** The English itself. Each line must read, and a phone line must fit its shared line. */
export function prepareEnglish(english: Lines): Prepared {
  const mistakes: string[] = [];
  const words: Record<string, Line> = {};
  for (const [name, text] of Object.entries(english)) {
    const shared = isPhone(name) ? english[name.replace(PHONE, '')] : text;
    if (shared === undefined) mistakes.push(`${name}: there is no ${name.replace(PHONE, '')}`);
    const source = shared ?? text;
    const values = valuesOrMistake(source);
    const mistake = typeof values === 'string' ? values : mistakeIn(name, text, source);
    if (mistake !== null || text.trim() === '') mistakes.push(`${name}: ${mistake ?? 'is empty'}`);
    else if (typeof values !== 'string' && !isPhone(name) && !isMarket(name)) {
      words[name] = prepared(text, values, 'ltr');
    }
  }
  return { words, mistakes, missing: [], old: [], unused: [] };
}
