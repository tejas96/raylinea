import type { TranslatedText } from '@raylinea/contracts';

/** A language's name in itself: read the same in every language, so never translated. */
export function namedInItself(endonym: string): TranslatedText {
  return endonym as TranslatedText;
}
