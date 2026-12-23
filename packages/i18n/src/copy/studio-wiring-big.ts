import type { Translator } from '../runtime';

type T = Translator['t'];

/** A big site (`T-M05-006`, `E14`, `E52`, `E53`): its boards, and the inverters of one. */
const BIG = {
  board: /*i18n*/ { id: 'Board {nth}' },
  tag: /*i18n*/ {
    id: '{count, plural, one {Board {nth}: # inverter} other {Board {nth}: # inverters}}',
  },
  title: /*i18n*/ {
    id: '{count, plural, one {Board {nth} · # inverter} other {Board {nth} · # inverters}}',
  },
  holds: /*i18n*/ {
    id: '{count, plural, one {# inverter, {panels}} other {# inverters, {panels}}}',
  },
  strings: /*i18n*/ { id: '{count, plural, one {# string} other {# strings}}' },
  span: /*i18n*/ { id: '{strings}, {from, number} to {to, number}' },
} as const;

export function studioWiringBigWords(t: T) {
  return {
    board: (nth: number) => t(BIG.board, { nth }),
    /** On the house: "Board 1: 20 inverters". */
    tag: (nth: number, count: number) => t(BIG.tag, { nth, count }),
    title: (nth: number, count: number) => t(BIG.title, { nth, count }),
    /** "20 inverters, 5,000 panels". */
    holds: (count: number, panels: string) => t(BIG.holds, { count, panels }),
    /** "14 strings, 1 to 14"; without their numbers where they do not follow each other. */
    strings: (count: number, span: readonly [number, number] | null) => {
      const strings = t(BIG.strings, { count });
      return span === null ? strings : t(BIG.span, { strings, from: span[0], to: span[1] });
    },
  };
}
