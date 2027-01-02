import type { IdentityPack } from '../identity/pack';

/** One piece of a name: written the same on both papers, or not. */
export interface NamePiece {
  readonly text: string;
  readonly isOther: boolean;
}

export type NameState = 'missing' | 'first' | 'same' | 'different';

export interface PaperName {
  readonly paper: string;
  readonly name: string;
  /** `first`: the one that the others are compared with. */
  readonly state: NameState;
  readonly pieces: readonly NamePiece[];
}

export interface NamesCheck {
  /** `open`: a paper's name is still missing, and nothing differs so far. */
  readonly result: 'same' | 'different' | 'open';
  readonly names: readonly PaperName[];
}

/** A dot, a comma or a second space on a paper is no other name, nor are capitals. */
const MARKS = /[.,'’`-]+/gu;
const lettersOf = (name: string) =>
  name.normalize('NFKC').replaceAll(MARKS, ' ').replaceAll(/\s+/gu, ' ').trim();
const keyOf = (name: string) => lettersOf(name).toLocaleLowerCase('en');

/** The longest run of letters that both have in one order, as a table of lengths from each place on. */
function commonLengths(one: readonly string[], other: readonly string[]): number[][] {
  const lengths = Array.from({ length: one.length + 1 }, () =>
    new Array<number>(other.length + 1).fill(0),
  );
  for (let row = one.length - 1; row >= 0; row -= 1) {
    for (let column = other.length - 1; column >= 0; column -= 1) {
      const below = lengths[row + 1] ?? [];
      const here = lengths[row];
      if (here === undefined) continue;
      here[column] =
        one[row] === other[column]
          ? (below[column + 1] ?? 0) + 1
          : Math.max(below[column] ?? 0, here[column + 1] ?? 0);
    }
  }
  return lengths;
}

function joined(letters: readonly { readonly text: string; readonly isOther: boolean }[]) {
  const pieces: NamePiece[] = [];
  for (const { text, isOther } of letters) {
    const last = pieces.at(-1);
    if (last === undefined || last.isOther !== isOther) pieces.push({ text, isOther });
    else pieces[pieces.length - 1] = { text: last.text + text, isOther };
  }
  return pieces;
}

/** Letters as people count them: one with its signs is one, in every script. */
const LETTERS = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const split = (text: string) => [...LETTERS.segment(text)].map(({ segment }) => segment);

/**
 * `name` in pieces, those marked that are not written so in `first`. Where a letter is missing, the one
 * before the gap is marked: a gap itself shows nothing.
 */
export function namePieces(first: string, name: string): readonly NamePiece[] {
  const one = split(keyOf(first));
  const shown = split(lettersOf(name));
  const other = shown.map((letter) => letter.toLocaleLowerCase('en'));
  const lengths = commonLengths(one, other);
  const isOther: boolean[] = [];
  const gapBefore = (column: number) => {
    if (column > 0) isOther[column - 1] = true;
  };
  let row = 0;
  for (const [column, letter] of other.entries()) {
    const start = row;
    const still = lengths[row]?.[column] ?? 0;
    while (row < one.length && one[row] !== letter && lengths[row + 1]?.[column] === still)
      row += 1;
    const isSame = one[row] === letter && still > 0;
    if (!isSame) row = start;
    isOther.push(!isSame);
    if (isSame && row > start) gapBefore(column);
    if (isSame) row += 1;
  }
  if (row < one.length) gapBefore(other.length);
  return joined(shown.map((text, column) => ({ text, isOther: isOther[column] ?? false })));
}

/**
 * Whether one and the same name stands on all papers that the market's help looks at, or `null` where
 * nothing looks. The first paper that has one is the measure: the grid company writes it, and nobody
 * changes it quickly.
 */
export function checkNames(
  { incentiveChecks: { samePapers } }: IdentityPack,
  names: Readonly<Record<string, string>>,
): NamesCheck | null {
  if (samePapers.length === 0) return null;
  const measure = samePapers.map((paper) => names[paper] ?? '').find((name) => keyOf(name) !== '');
  let isFirst = true;
  const checked = samePapers.map((paper): PaperName => {
    const name = names[paper]?.trim() ?? '';
    if (name === '' || measure === undefined)
      return { paper, name: '', state: 'missing', pieces: [] };
    if (isFirst) {
      isFirst = false;
      return { paper, name, state: 'first', pieces: [{ text: name, isOther: false }] };
    }
    const isSame = keyOf(name) === keyOf(measure);
    const pieces = isSame ? [{ text: name, isOther: false }] : namePieces(measure, name);
    return { paper, name, state: isSame ? 'same' : 'different', pieces };
  });
  const has = (state: NameState) => checked.some((each) => each.state === state);
  return {
    result: has('different') ? 'different' : has('missing') ? 'open' : 'same',
    names: checked,
  };
}
