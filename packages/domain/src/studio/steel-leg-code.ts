import type { LegEnd } from './steel';

/**
 * A leg's place as the steel's lists hold it: the number of its line, and its end as one small number. The
 * maker writes them, and every reader of a part, a note or a mark takes the leg back from them here.
 */

/** No line: the part stands on no leg line. */
export const NO_LINE = 0xffff;

const END_CODES: Readonly<Record<Exclude<LegEnd, 'middle'>, number>> = {
  front: 1,
  back: 2,
  top: 3,
};
const FIRST_MIDDLE = 4;
/** A leg's end as one small number: none, front, back, top, then each middle from the front. */
export const legEndCode = (end: LegEnd | null, mid = 0): number =>
  end === null ? 0 : end === 'middle' ? FIRST_MIDDLE + mid : END_CODES[end];
/** The end a code names; `null` for none. */
export function legEndOf(code: number): { readonly end: LegEnd; readonly mid: number } | null {
  if (code >= FIRST_MIDDLE) return { end: 'middle', mid: code - FIRST_MIDDLE };
  const end = (['front', 'back', 'top'] as const)[code - 1];
  return end === undefined ? null : { end, mid: 0 };
}
