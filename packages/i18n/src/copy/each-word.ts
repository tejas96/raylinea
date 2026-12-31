import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';

/** A list of messages by their names, and each of them in the words of a person's language. */
export type Words<Name extends string> = Readonly<Record<Name, { readonly id: string }>>;

export const eachWord = <Name extends string>(
  t: Translator['t'],
  words: Words<Name>,
): Readonly<Record<Name, TranslatedText>> =>
  Object.fromEntries(
    Object.entries<{ readonly id: string }>(words).map(([name, word]) => [name, t(word)]),
  ) as Record<Name, TranslatedText>;
