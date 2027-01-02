import type { UiLanguage } from '@raylinea/contracts';
import { carriedWords } from './carried-words';
import { AREA_LOADERS, LOADERS } from './made/loaders';
import type { Packs } from './made/words';
import type { PreparedWords, WordModule } from './prepared';

/** The words of one part of the product, in a file of their own: `lead`. */
export type Pack = keyof Packs;

const wordsOf = (file: WordModule) => ('words' in file ? file.words : file.default.words);

/** The words of a language are the same for everyone, so a server may keep them between requests. */
const kept = new Map<string, Promise<PreparedWords>>();

/**
 * How long a failure stays the answer. React asks again as soon as it hears of one: without the same
 * promise it would ask for ever, and never show its error.
 */
const FAILED_FOR_MS = 1000;

function keep(key: string, load: () => Promise<WordModule>): Promise<PreparedWords> {
  const before = kept.get(key);
  if (before !== undefined) return before;
  const asked = load().then(wordsOf);
  kept.set(key, asked);
  asked.catch(() => setTimeout(() => kept.delete(key), FAILED_FOR_MS));
  return asked;
}

/**
 * What every page says, in one language: a browser fetches one file, a server reads it the first time
 * someone needs it. The same promise comes back each time, which React's `use` needs. One that failed can
 * be asked for again after a moment.
 */
export const loadWords = (language: UiLanguage): Promise<PreparedWords> =>
  keep(language, LOADERS[language]);

/** The words of one part. The first page brings its own along, so nothing is fetched for them. */
export const loadPack = (language: UiLanguage, pack: Pack): Promise<PreparedWords> =>
  carriedWords(language, pack) ?? keep(`${language}/${pack}`, AREA_LOADERS[language][pack]);

/** Every word of a language, for a server: a mail, a file, a notice on a device. */
export function loadAllWords(language: UiLanguage): Promise<readonly PreparedWords[]> {
  const packs = Object.keys(AREA_LOADERS[language]) as Pack[];
  return Promise.all([loadWords(language), ...packs.map((pack) => loadPack(language, pack))]);
}
