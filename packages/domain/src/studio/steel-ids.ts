/**
 * The ids a design gives its steel: short, so 2,000 rows stay small, and one of a kind.
 * Each is a brand: a reader takes one through its check, and a writer through its maker. A row's
 * lines and purlins count on (`hand.last` keeps the last id it gave out), so a pulled line's id never
 * comes back to name another. Frames, walkways and pergolas keep no counter: a new one takes the
 * lowest number free, since what named a gone one goes in the same change (`steelTidied`).
 */

declare const STEEL_FRAME: unique symbol;
/** A frame of the design, `f1` to `f99`. */
export type SteelFrameId = string & { readonly [STEEL_FRAME]: true };
declare const STEEL_PART: unique symbol;
/**
 * A line or a purlin of a row, `a` to `zz`, given inside the row and never used again in it; a
 * pergola's post, given inside the pergola.
 */
export type PartId = string & { readonly [STEEL_PART]: true };
declare const STEEL_WALK: unique symbol;
/** A walkway of the design, `w1` to `w99`. */
export type WalkId = string & { readonly [STEEL_WALK]: true };
/** What a walkway is called by. */
export const walkNumberOf = (id: WalkId): number => Number.parseInt(id.slice(1), 10);

declare const STEEL_PERGOLA: unique symbol;
/** A pergola of the design, `g1` to `g50`. Its posts are `PartId`s, given inside it. */
export type PergolaId = string & { readonly [STEEL_PERGOLA]: true };

const FRAME_ID = /^f[1-9]\d?$/;
const PART_ID = /^[a-z]{1,2}$/;
const WALK_ID = /^w[1-9]\d?$/;
/** A pergola's id: `g1` to `g50`. */
export const PERGOLA_ID = /^g(?:[1-9]|[1-4]\d|50)$/;

export const isSteelFrameId = (text: string): text is SteelFrameId => FRAME_ID.test(text);
export const isPartId = (text: string): text is PartId => PART_ID.test(text);
export const isWalkId = (text: string): text is WalkId => WALK_ID.test(text);
export const isPergolaId = (text: string): text is PergolaId => PERGOLA_ID.test(text);

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
/** The most ids one row gives out: `a` to `z`, then `aa` to `zz`. */
export const PART_IDS_MAX = LETTERS.length + LETTERS.length ** 2;

/** The `n`th frame id, from 1; `null` past `f99`. */
export function steelFrameIdOf(n: number): SteelFrameId | null {
  const id = `f${n}`;
  return Number.isInteger(n) && isSteelFrameId(id) ? id : null;
}

/** The `n`th walkway id, from 1; `null` past `w99`. */
export function walkIdOf(n: number): WalkId | null {
  const id = `w${n}`;
  return Number.isInteger(n) && isWalkId(id) ? id : null;
}

/** The `n`th pergola id, from 1; `null` past `g50`. */
export function pergolaIdOf(n: number): PergolaId | null {
  const id = `g${n}`;
  return Number.isInteger(n) && isPergolaId(id) ? id : null;
}

/** The `n`th id a row gives out, from 0: `a`, … `z`, `aa`, … `zz`; `null` past the last. */
export function partIdOf(n: number): PartId | null {
  if (!Number.isInteger(n) || n < 0 || n >= PART_IDS_MAX) return null;
  const two = n - LETTERS.length;
  const id =
    two < 0
      ? (LETTERS[n] ?? '')
      : `${LETTERS[Math.floor(two / LETTERS.length)]}${LETTERS[two % LETTERS.length]}`;
  return isPartId(id) ? id : null;
}
