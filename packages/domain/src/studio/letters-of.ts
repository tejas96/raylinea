/** The letters that name the corners, the walls and the things of a drawing. */

const FIRST_LETTER = 'A'.charCodeAt(0);
const LETTERS = 26;

/** `A` to `Z`, then `AA`. */
export function letterOf(index: number): string {
  const last = String.fromCharCode(FIRST_LETTER + (index % LETTERS));
  return index < LETTERS ? last : `${letterOf(Math.floor(index / LETTERS) - 1)}${last}`;
}
