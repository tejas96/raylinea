/**
 * How wide words stand on a drawing, for a server that has no letters to measure. Words that are too long for
 * their place are set in smaller letters, never cut.
 */

/**
 * Each letter from the space to `~` of Geist, the letters of the sheets, in hundredths of its size: the bold ones,
 * which the plain never pass. The second table is of Newsreader, the letters of the titles.
 */
// biome-ignore format: a table, sixteen letters a line
const PLAIN = [
  24, 25, 38, 56, 66, 82, 68, 20, 31, 31, 43, 57, 23, 42, 23, 51,
  69, 43, 65, 64, 65, 66, 62, 54, 65, 62, 31, 31, 55, 55, 55, 59,
  95, 71, 70, 73, 71, 62, 60, 73, 72, 29, 62, 68, 59, 91, 75, 77,
  67, 76, 69, 67, 59, 70, 71, 100, 66, 62, 58, 38, 49, 38, 45, 56,
  27, 58, 63, 58, 63, 60, 43, 62, 61, 27, 31, 63, 30, 90, 61, 61,
  63, 63, 41, 56, 43, 60, 59, 84, 63, 57, 57, 41, 29, 41, 53,
];
// biome-ignore format: a table, sixteen letters a line
const SERIF = [
  23, 28, 38, 59, 59, 81, 73, 21, 30, 30, 44, 52, 25, 36, 24, 41,
  59, 59, 59, 59, 59, 59, 59, 59, 59, 59, 27, 28, 52, 52, 52, 47,
  90, 74, 67, 71, 78, 66, 61, 76, 82, 36, 46, 75, 62, 100, 78, 79,
  63, 79, 68, 57, 69, 78, 71, 100, 74, 71, 65, 33, 41, 33, 52, 42,
  50, 48, 56, 45, 57, 48, 37, 51, 58, 30, 27, 56, 28, 85, 59, 54,
  58, 56, 42, 40, 36, 56, 54, 77, 52, 54, 45, 33, 25, 33, 52,
];
const FIRST = 32;
/** A letter of another script, or a sign: as wide as the widest of them are on the whole. */
const OTHER = 72;
/** A sign that joins the letter before it, as the vowels of Hindi do: over or under it, or at its side. */
const OVER_LETTER = /\p{Mn}/u;
const BESIDE_LETTER = /\p{Mc}/u;
const BESIDE = 30;

function otherWide(letter: string): number {
  if (OVER_LETTER.test(letter)) return 0;
  return BESIDE_LETTER.test(letter) ? BESIDE : OTHER;
}

interface Letters {
  readonly serif?: boolean;
}

/** How wide a text stands in letters of `size`. */
export function wordsWide(text: string, size: number, { serif = false }: Letters = {}): number {
  const table = serif ? SERIF : PLAIN;
  let sum = 0;
  for (const letter of text)
    sum += table[(letter.codePointAt(0) ?? 0) - FIRST] ?? otherWide(letter);
  return (sum * size) / 100;
}

/** The size of letters by which a text stands in a width: `size`, or smaller. */
export function sizeWithin(text: string, size: number, wide: number, letters?: Letters): number {
  const needs = wordsWide(text, size, letters);
  return needs <= wide ? size : Math.floor((size * wide * 100) / needs) / 100;
}

/** A sign that stands with the letter before it: no line begins with one. */
const JOINS = /\p{M}/u;

/** A word in pieces that each stand in a width: whole, where all of it does. */
function piecesOf(word: string, size: number, wide: number): readonly string[] {
  const pieces: string[] = [''];
  for (const letter of word) {
    const last = pieces.at(-1) ?? '';
    const full = last !== '' && !JOINS.test(letter) && wordsWide(last + letter, size) > wide;
    if (full) pieces.push(letter);
    else pieces[pieces.length - 1] = last + letter;
  }
  return pieces;
}

/**
 * A text on as many lines as it needs, broken between words, and inside a word only where it is longer than a
 * line. `most`: so many lines at the most, the last with all the rest.
 */
export function linesWithin(
  text: string,
  size: number,
  wide: number,
  most = Number.POSITIVE_INFINITY,
): readonly string[] {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    piecesOf(word, size, wide).forEach((piece, i) => {
      const last = lines.at(-1);
      const longer = last === undefined ? piece : `${last}${i === 0 ? ' ' : ''}${piece}`;
      const full = last === undefined || wordsWide(longer, size) > wide;
      if (full && lines.length < most) lines.push(piece);
      else lines[lines.length - 1] = longer;
    });
  }
  return lines;
}
