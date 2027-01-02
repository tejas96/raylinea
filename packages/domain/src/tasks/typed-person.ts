import type { UiLanguage } from '../format/languages';
import type { FormatPack } from '../format/pack';
import { spokenDaysOf } from '../format/spoken-days';

/** Somebody who can be meant by a name in a line. */
export interface LinePerson {
  readonly id: string;
  // A fact: what the person is called.
  readonly name: string;
}

interface NamedAt {
  /** Where the words that lead to the name begin. */
  readonly from: number;
  /** Where the name begins, and where it can end. */
  readonly name: number;
  readonly to: number;
  /** It reaches to there: the words behind it, or the end of the line, fix it. */
  readonly isWhole: boolean;
  /** How many words behind it belong to it: "के लिए". */
  readonly behind: number;
}

const NAME_WORDS = 3;
const AT = '@';
const plain = (word: string) => word.toLocaleLowerCase().replace(/[.,;:!?]+$/u, '');

interface Around {
  readonly left: readonly string[];
  readonly right: readonly string[];
}

const wordsOf = (text = '') => text.trim().split(/\s+/u).filter(Boolean).map(plain);
const aroundOf = (pattern: string): Around => {
  const [left, right] = pattern.split('*');
  return { left: wordsOf(left), right: wordsOf(right) };
};
const standsAt = (words: readonly string[], side: readonly string[], from: number) =>
  side.length > 0 &&
  from >= 0 &&
  side.every((word, plus) => plain(words[from + plus] ?? '') === word);

/** The places where a name can stand at one word, by one pattern. */
function placesAt(words: readonly string[], { left, right }: Around, at: number): NamedAt[] {
  if (standsAt(words, left, at - left.length)) {
    return [{ from: at - left.length, name: at, to: words.length, isWhole: false, behind: 0 }];
  }
  if (!standsAt(words, right, at)) return [];
  const sizes = [...Array(NAME_WORDS).keys()].map((size) => at - size - 1);
  return sizes
    .filter((from) => from >= 0)
    .map((from) => ({ from, name: from, to: at, isWhole: true, behind: right.length }));
}

/** The places where a name can stand: "@Priya", "for Priya", "प्रिया के लिए". `patterns` hold `*` for the name. */
function placesIn(words: readonly string[], patterns: readonly string[]): readonly NamedAt[] {
  const marked = words.flatMap((word, at): NamedAt[] =>
    word.startsWith(AT) && word.length > 1
      ? [{ from: at, name: at, to: words.length, isWhole: false, behind: 0 }]
      : [],
  );
  const around = patterns.map(aroundOf);
  return [
    ...marked,
    ...around.flatMap((each) => words.flatMap((_, at) => placesAt(words, each, at))),
  ];
}

const nameAt = (words: readonly string[], from: number, to: number) =>
  plain(words.slice(from, to).join(' ').replace(AT, ''));

/** What to ask the server for, so that people after the first page are found too; `''` for nobody named. */
export function personAsked(line: string, patterns: readonly string[]): string {
  const words = line.trim().split(/\s+/u);
  const last = placesIn(words, patterns).at(-1);
  if (last === undefined) return '';
  const from = last.behind > 0 ? last.to - 1 : last.name;
  return nameAt(words, from, from + 1);
}

/** Who has this whole name, or else everybody with this first name. */
function peopleNamed(typed: string, people: readonly LinePerson[]): readonly LinePerson[] {
  const whole = people.filter(({ name }) => plain(name) === typed);
  if (whole.length > 0) return whole;
  return people.filter(({ name }) => plain(name.split(/\s+/u)[0] ?? '') === typed);
}

export interface NamedInLine {
  /** Whom the line gives the job to, with no doubt. */
  readonly person: LinePerson | null;
  /** Who can be meant, for a press: two of one first name, or a name that can belong to the job itself. */
  readonly offered: readonly LinePerson[];
  /** The line without the words that name them. */
  readonly rest: string;
}

interface Meant {
  readonly people: readonly LinePerson[];
  readonly rest: string;
}

/** Who is named at one place, the longest name first. */
function meantAt(
  words: readonly string[],
  place: NamedAt,
  people: readonly LinePerson[],
): Meant | null {
  // With no fixed end it ends where a person's name does.
  const shortest = place.isWhole ? place.to - 1 : place.name;
  for (let to = Math.min(place.to, place.name + NAME_WORDS); to > shortest; to -= 1) {
    const named = peopleNamed(nameAt(words, place.name, to), people);
    const left = [...words.slice(0, place.from), ...words.slice(to + place.behind)].join(' ');
    // A line that began with the name begins with its next word now.
    const rest = place.from > 0 ? left : left.charAt(0).toLocaleUpperCase() + left.slice(1);
    if (named.length > 0 && rest !== '') return { people: named, rest };
  }
  return null;
}

const firstOf = <From>(all: readonly From[], read: (each: From) => Meant | null): Meant | null => {
  for (const each of all) {
    const meant = read(each);
    if (meant !== null) return meant;
  }
  return null;
};

/** A name with no word that leads to it, as the last words of a line: "Call the store tomorrow Priya". */
function endsOf(words: readonly string[]): readonly NamedAt[] {
  const to = words.length;
  return [...Array(NAME_WORDS).keys()]
    .map((size) => to - NAME_WORDS + size)
    .filter((from) => from > 0)
    .map((from) => ({ from, name: from, to, isWhole: true, behind: 0 }));
}

/**
 * Whom a line names. `isTold` answers whether a line without its last words ends in a day or a time: a name
 * behind that is no part of the job any more.
 */
export function namedInLine(
  line: string,
  patterns: readonly string[],
  people: readonly LinePerson[],
  isTold: (rest: string) => boolean,
): NamedInLine {
  const words = line.trim().split(/\s+/u);
  const read = (place: NamedAt) => meantAt(words, place, people);
  const led = firstOf(placesIn(words, patterns), read);
  const last = led === null ? firstOf(endsOf(words), read) : null;
  const meant =
    led ?? last ?? read({ from: 0, name: 0, to: words.length, isWhole: false, behind: 0 });
  if (meant === null) return { person: null, offered: [], rest: line };
  const { people: named, rest } = meant;
  const isGiven = led !== null || (last !== null && isTold(rest));
  const only = named.length === 1 ? named[0] : undefined;
  return only !== undefined && isGiven
    ? { person: only, offered: [], rest }
    : { person: null, offered: named, rest };
}

/** The word of a line that can be a name with nothing before it, to ask for in a team of many. */
export const lastWordOf = (line: string): string => plain(line.trim().split(/\s+/u).at(-1) ?? '');

/** How the reader and the market's languages say for whom a job is: "for *", "* के लिए". */
export function whoWords(pack: FormatPack, language: UiLanguage): readonly string[] {
  return [...new Set(spokenDaysOf([language, ...pack.languages]).who)];
}
