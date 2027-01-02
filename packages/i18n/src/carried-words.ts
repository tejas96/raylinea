import type { UiLanguage } from '@raylinea/contracts';
import type { PreparedWords } from './prepared';

/** Where a page carries the words of its own part, by language and part. */
const PLACE = '__raylinea_words';

type Carried = Readonly<Record<string, PreparedWords | undefined>>;
type Ready = Promise<PreparedWords> & { status: 'fulfilled'; value: PreparedWords };

const keyOf = (language: UiLanguage, pack: string) => `${language}/${pack}`;
const taken = new Map<string, Ready>();

/**
 * In the browser: words that came with the page, already settled in the way that React's `use` reads, so
 * the first draw there waits for nothing and is the same as the server's.
 */
export function carriedWords(
  language: UiLanguage,
  pack: string,
): Promise<PreparedWords> | undefined {
  if (typeof window === 'undefined') return undefined;
  const key = keyOf(language, pack);
  const before = taken.get(key);
  if (before !== undefined) return before;
  const words = (window as unknown as Record<typeof PLACE, Carried | undefined>)[PLACE]?.[key];
  if (words === undefined) return undefined;
  const ready: Ready = Object.assign(Promise.resolve(words), {
    status: 'fulfilled' as const,
    value: words,
  });
  taken.set(key, ready);
  return ready;
}

/** As a line of script: nothing in it can end the script, or be read as the end of a line. */
export const wordsScript = (language: UiLanguage, pack: string, words: PreparedWords): string =>
  `(self.${PLACE}??={})[${JSON.stringify(keyOf(language, pack))}]=${JSON.stringify(words).replace(
    /[<>&\u2028\u2029]/g,
    (sign) => `\\u${sign.charCodeAt(0).toString(16).padStart(4, '0')}`,
  )};`;
