import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lineAt, newlinesOf } from './repo-files';

/**
 * Reads the colours a class list sets, for `ui-colour-pairs`: `bg-primary text-primary-foreground`,
 * each name through the `--color-*` map in `tailwind.css`. A state's class (`hover:`, `off:`) stands
 * over the plain one, so `bg-card text-foreground hover:bg-muted` draws the words on both. A list is
 * one string: words whose ground another string sets are not read, as with a CSS rule.
 */
const CLASS_NAMES = 'packages/ui/src/tailwind.css';
const NAMED_COLOUR = /--color-([\w-]+)\s*:\s*var\(--([\w-]+)\)/g;
const COMMENT = /\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/[^\n]*/g;
const STRING = /(['"`])((?:(?!\1)[^\\]|\\.)*?)\1/g;
/** The states before the name, then what it sets, then its colour. */
const COLOUR_CLASS = /^((?:(?:\[[^\]]*\]|[^\s[\]:])+:)*)(bg|text)-(.+?)!?$/;
/** A value written in the class itself, or a colour let through: no name says what it is. A `text-` may
    be a size, so only a `bg-` with a name the map lacks is a finding too. */
const UNNAMED = /^[([]|\//;

interface ClassColour {
  state: string;
  sets: 'bg' | 'text';
  token: string;
}

export interface ClassPair {
  fg: string;
  bg: string;
  line: number;
}

/** Each colour name a class may use, with the token it stands for. */
export function classColourNames(repo: string): Map<string, string> {
  const css = readFileSync(join(repo, CLASS_NAMES), 'utf8').replace(COMMENT, newlinesOf);
  const names = new Map([...css.matchAll(NAMED_COLOUR)].map((m) => [m[1] ?? '', m[2] ?? '']));
  if (names.size === 0) throw new Error(`ui-class-colours: ${CLASS_NAMES} names no colour`);
  return names;
}

function pairsOf(colours: ClassColour[]): { fg: string; bg: string }[] {
  const at = (state: string, sets: ClassColour['sets']) =>
    colours.findLast((each) => each.state === state && each.sets === sets)?.token;
  return [...new Set(colours.map(({ state }) => state))].flatMap((state) => {
    const fg = at(state, 'text') ?? at('', 'text');
    const bg = at(state, 'bg') ?? at('', 'bg');
    return fg === undefined || bg === undefined ? [] : [{ fg, bg }];
  });
}

/** One list's colours, and each class that hides its colour from this read. */
function coloursOf(
  list: string,
  names: Map<string, string>,
): { colours: ClassColour[]; unnamed: string[] } {
  const colours: ClassColour[] = [];
  const unnamed: string[] = [];
  for (const word of list.split(/\s+/)) {
    const [, state = '', sets, name = ''] = COLOUR_CLASS.exec(word) ?? [];
    const token = names.get(name);
    if (token !== undefined) colours.push({ state, sets: sets === 'bg' ? 'bg' : 'text', token });
    else if (UNNAMED.test(name) || (sets === 'bg' && name !== 'transparent')) unnamed.push(word);
  }
  return { colours, unnamed };
}

/** Every pair the class lists of one file draw, and each class whose colour has no name. */
export function readClassColours(
  text: string,
  names: Map<string, string>,
): { pairs: ClassPair[]; unnamed: { value: string; line: number }[] } {
  const source = text.replace(COMMENT, newlinesOf);
  const lists = [...source.matchAll(STRING)].map((string) => ({
    line: lineAt(source, string.index ?? 0),
    ...coloursOf(string[2] ?? '', names),
  }));
  return {
    pairs: lists.flatMap(({ colours, line }) =>
      pairsOf(colours).map((pair) => ({ ...pair, line })),
    ),
    unnamed: lists.flatMap(({ unnamed, line }) => unnamed.map((value) => ({ value, line }))),
  };
}
