import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { sentencesOf } from './list-of';

type T = Translator['t'];

/** A small inverter under each panel: lines to the meter, no strings. */
const SMALL = {
  count: /*i18n*/ { id: '{count, plural, one {# small inverter} other {# small inverters}}' },
  lines: /*i18n*/ {
    id: '{lines, plural, one {# line to the meter} other {# lines to the meter}}, {longest, plural, one {# panel at most on one} other {# panels at most on one}}',
  },
  plain: /*i18n*/ { id: '{count, plural, one {# line} other {# lines}}' },
  button: /*i18n*/ { id: 'Lines' },
  name: /*i18n*/ { id: 'Small inverters' },
  under: /*i18n*/ { id: 'One under each panel. No string is needed' },
  underTwo: /*i18n*/ {
    id: '{count, plural, other {One under every # panels. No string is needed}}',
  },
  use: /*i18n*/ { id: 'Use small inverters' },
  free: /*i18n*/ { id: 'On a line of their own to the meter' },
  big: /*i18n*/ {
    id: '{count, plural, one {It starts with #, but it is too big for it} other {It starts with #, but it is too big for them}}',
  },
  more: /*i18n*/ { id: 'More panels' },
  moreWhy: /*i18n*/ {
    id: '{count, plural, one {A string needs # panel or more here} other {A string needs # panels or more here}}',
  },
  line: /*i18n*/ { id: 'Line {nth}' },
  lineOnPhase: /*i18n*/ { id: 'Line {nth}, on phase {phase, number}' },
  lineMost: /*i18n*/ {
    id: '{count, plural, one {# panel is the most here} other {# panels are the most here}}',
  },
} as const;

/** A small part under a panel (`E04`, `E13`), and the ones a market asks for. */
const PART = {
  count: /*i18n*/ { id: '{count, plural, one {# optimiser} other {# optimisers}}' },
  why: /*i18n*/ { id: 'Wins most of it back. One small part under each' },
  add: /*i18n*/ { id: '{count, plural, one {Add # optimiser} other {Add # optimisers}}' },
  won: /*i18n*/ {
    id: '{count, plural, one {# optimiser on string {string}} other {# optimisers on string {string}}}',
  },
  wonWhy: /*i18n*/ { id: 'Their shade no longer pulls the others down' },
  take: /*i18n*/ { id: 'Take the optimisers off' },
  shutTitle: /*i18n*/ { id: 'Here each panel must shut off on the roof' },
  shutParts: /*i18n*/ { id: '{count, plural, one {# shut-off part} other {# shut-off parts}}' },
  shutWhy: /*i18n*/ { id: 'One under each panel. Your strings stay' },
  shutSwaps: /*i18n*/ {
    id: '{count, plural, one {Your # optimiser goes} other {Your # optimisers go}}',
  },
  shutAdd: /*i18n*/ { id: 'Add the parts' },
  shutSmall: /*i18n*/ { id: 'They shut off by themselves' },
  shutNone: /*i18n*/ { id: 'Your catalog has no part for this. Add one, then come back.' },
} as const;

export function studioWiringSmallWords(t: T) {
  return {
    count: (count: number) => t(SMALL.count, { count }),
    /** "6 lines to the meter, 7 panels at most on one". */
    lines: (lines: number, longest: number) => t(SMALL.lines, { lines, longest }),
    plain: (count: number) => t(SMALL.plain, { count }),
    /** Beside the inverters or the strings of a wiring that has both. */
    both: (first: string, second: string): TranslatedText => assembled(`${first} + ${second}`),
    button: t(SMALL.button),
    name: t(SMALL.name),
    /** `each`: so many panels hang on one small inverter. */
    under: (each: number) => (each === 1 ? t(SMALL.under) : t(SMALL.underTwo, { count: each })),
    use: t(SMALL.use),
    free: t(SMALL.free),
    big: (count: number) => t(SMALL.big, { count }),
    more: t(SMALL.more),
    moreWhy: (count: number) => t(SMALL.moreWhy, { count }),
    /** `phase`: of a 3-phase meter; `null` for a line on all of them. */
    line: (nth: number, phase: number | null) =>
      phase === null ? t(SMALL.line, { nth }) : t(SMALL.lineOnPhase, { nth, phase }),
    lineMost: (count: number) => t(SMALL.lineMost, { count }),
  };
}

export function studioWiringPartWords(t: T) {
  return {
    count: (count: number) => t(PART.count, { count }),
    why: t(PART.why),
    add: (count: number) => t(PART.add, { count }),
    won: (count: number, string: number) => t(PART.won, { count, string }),
    wonWhy: t(PART.wonWhy),
    take: t(PART.take),
    shut: {
      title: t(PART.shutTitle),
      parts: (count: number) => t(PART.shutParts, { count }),
      /** `swaps`: so many optimisers go for them. */
      why: (swaps: number): TranslatedText => {
        const why = t(PART.shutWhy);
        return swaps === 0 ? why : sentencesOf(t, why, t(PART.shutSwaps, { count: swaps }));
      },
      add: t(PART.shutAdd),
      small: t(PART.shutSmall),
      none: t(PART.shutNone),
    },
  };
}
