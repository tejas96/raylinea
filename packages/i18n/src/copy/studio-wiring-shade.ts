import type { Translator } from '../runtime';
import { SHADE } from './studio-wiring-fault-strings';

type T = Translator['t'];

/** Shade on a string, and what to do about it (`T-M05-006`, `E04`). */
const CARD = {
  line: /*i18n*/ {
    id: '{count, plural, one {It stands in shade for much of the day} other {They stand in shade for much of the day}}',
  },
  own: /*i18n*/ { id: 'Each string gets its own input' },
  toInput: /*i18n*/ { id: 'Move it to input {input}' },
  toInputWhy: /*i18n*/ { id: 'That one is free. The other string makes its full power again' },
  leave: /*i18n*/ { id: 'Leave it' },
  leaveWhy: /*i18n*/ { id: 'String {string} makes about {percent} less' },
  tag: /*i18n*/ { id: 'In shade' },
} as const;

export function studioWiringShadeWords(t: T) {
  return {
    title: (count: number, string: number) => t(SHADE.title, { count, string }),
    line: (count: number) => t(CARD.line, { count }),
    own: t(CARD.own),
    toInput: (input: number) => t(CARD.toInput, { input }),
    toInputWhy: t(CARD.toInputWhy),
    leave: t(CARD.leave),
    leaveWhy: (string: number, percent: string) => t(CARD.leaveWhy, { string, percent }),
    tag: t(CARD.tag),
  };
}
