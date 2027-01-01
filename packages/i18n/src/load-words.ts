import type { UiLanguage } from '@raylinea/contracts';
import { LOADERS } from './made/loaders';
import type { PreparedWords, WordModule } from './prepared';

const wordsOf = (file: WordModule) => ('words' in file ? file.words : file.default.words);

/** The words of a language are the same for everyone, so a server may keep them between requests. */
const kept = new Map<UiLanguage, Promise<PreparedWords>>();

/**
 * How long a failure stays the answer. React asks again as soon as it hears of one: without the same
 * promise it would ask for ever, and never show its error.
 */
const FAILED_FOR_MS = 1000;

/**
 * One language, and no other: a browser fetches one file, a server reads it the first time someone needs
 * it. The same promise comes back each time, which React's `use` needs. One that failed can be asked for
 * again after a moment.
 */
export function loadWords(language: UiLanguage): Promise<PreparedWords> {
  const before = kept.get(language);
  if (before !== undefined) return before;
  const asked = LOADERS[language]().then(wordsOf);
  kept.set(language, asked);
  asked.catch(() => setTimeout(() => kept.delete(language), FAILED_FOR_MS));
  return asked;
}
