import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { shownAsSent } from './assembled';

type T = Translator['t'];

const LIST = {
  two: /*i18n*/ { id: '{first} and {second}' },
  three: /*i18n*/ { id: '{first}, {second} and {third}' },
  four: /*i18n*/ { id: '{first}, {second}, {third} and {fourth}' },
  five: /*i18n*/ { id: '{first}, {second}, {third}, {fourth} and {fifth}' },
} as const;

/** A few things as one phrase in the reader's own way of listing — at most the five there are. */
export function listOf(t: T, items: readonly TranslatedText[]): TranslatedText {
  const [first = '', second = '', third = '', fourth = '', fifth = ''] = items;
  if (items.length <= 1) return shownAsSent(first);
  if (items.length === 2) return t(LIST.two, { first, second });
  if (items.length === 3) return t(LIST.three, { first, second, third });
  if (items.length === 4) return t(LIST.four, { first, second, third, fourth });
  return t(LIST.five, { first, second, third, fourth, fifth });
}

const SENTENCES = /*i18n*/ { id: '{first}. {second}' };

/** One short sentence after another, with the language's own full stop between them. */
export const sentencesOf = (t: T, first: TranslatedText, second: TranslatedText): TranslatedText =>
  t(SENTENCES, { first, second });
