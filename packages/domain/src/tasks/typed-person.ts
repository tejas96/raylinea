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
    return [{ from: at - left.length, name: at, to: words.length, behind: 0 }];
  }
  if (!standsAt(words, right, at)) return [];
  const sizes = [...Array(NAME_WORDS).keys()].map((size) => at - size - 1);
  return sizes
    .filter((from) => from >= 0)
    .map((from) => ({ from, name: from, to: at, behind: right.length }));
}

/** The places where a name can stand: "@Priya", "for Priya", "प्रिया के लिए". `patterns` hold `*` for the name. */
function placesIn(words: readonly string[], patterns: readonly string[]): readonly NamedAt[] {
  const marked = words.flatMap((word, at): NamedAt[] =>
    word.startsWith(AT) && word.length > 1
      ? [{ from: at, name: at, to: words.length, behind: 0 }]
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

/** Who has this whole name, or this first name as the only one: of two, nobody is chosen by guess. */
function personNamed(typed: string, people: readonly LinePerson[]): LinePerson | undefined {
  const whole = people.find(({ name }) => plain(name) === typed);
  const first = people.filter(({ name }) => plain(name.split(/\s+/u)[0] ?? '') === typed);
  return whole ?? (first.length === 1 ? first[0] : undefined);
}

interface TakenPerson {
  readonly line: string;
  readonly person: LinePerson | null;
}

/** The person at one place, the longest name first. */
function takenAt(
  words: readonly string[],
  place: NamedAt,
  people: readonly LinePerson[],
): TakenPerson | null {
  // Words that follow a name fix its end; else it ends where a person's name does.
  const shortest = place.behind > 0 ? place.to - 1 : place.name;
  for (let to = Math.min(place.to, place.name + NAME_WORDS); to > shortest; to -= 1) {
    const person = personNamed(nameAt(words, place.name, to), people);
    const rest = [...words.slice(0, place.from), ...words.slice(to + place.behind)].join(' ');
    if (person !== undefined && rest !== '') return { line: rest, person };
  }
  return null;
}

/** The person a line names, and the line without those words. */
export function takePerson(
  line: string,
  patterns: readonly string[],
  people: readonly LinePerson[],
): TakenPerson {
  const words = line.trim().split(/\s+/u);
  for (const place of placesIn(words, patterns)) {
    const taken = takenAt(words, place, people);
    if (taken !== null) return taken;
  }
  return { line, person: null };
}

/** How the reader and the market's languages say for whom a job is: "for *", "* के लिए". */
export function whoWords(pack: FormatPack, language: UiLanguage): readonly string[] {
  return [...new Set(spokenDaysOf([language, ...pack.languages]).who)];
}
