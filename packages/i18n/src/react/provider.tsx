'use client';
import type { UiLanguage } from '@raylinea/contracts';
import { type FormatPack, languageRead, languagesOffered } from '@raylinea/domain';
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { loadWords } from '../load-words';
import { type Translator, translatorOf } from '../translator';

/** The reader's language and the company's market: one provider has both, so they cannot disagree. */
export interface Reader extends Translator {
  /** `null` until a company is known. */
  readonly market: FormatPack | null;
  /** What a person chooses from here. */
  readonly languages: readonly UiLanguage[];
  /**
   * The person's own choice. It loads that language's file, and the page stays as it is meanwhile; it
   * rejects, and nothing changes, when the file does not come.
   */
  readonly setLanguage: (next: UiLanguage) => Promise<void>;
}

const ReaderContext = createContext<Reader | null>(null);

export interface WordsProviderProps {
  /** What the page opens in while nobody is signed in: the one chosen on this device, or `matchLanguage`. */
  language: UiLanguage;
  /** The signed-in person's own language, or `null`. When it changes, the page follows it. */
  follow: UiLanguage | null;
  /** The formats of the company's market, its own time zone put in. */
  market: FormatPack | null;
  /** Keep what the person chose here. Never called for a language the page only followed. */
  onChosen: (next: UiLanguage) => void;
  children: ReactNode;
}

/**
 * The words and the market, with no page under them: a web app takes `LanguageProvider` of `@raylinea/ui`,
 * which is this and what a browser needs. It goes inside a `Suspense`: the first page waits for its one
 * language file, on the server too, so it never shows English first. A switch does not remount anything,
 * so a half-typed form stays.
 */
export function WordsProvider({
  language,
  follow: chosen,
  market,
  onChosen,
  children,
}: WordsProviderProps) {
  const follow = chosen === null ? null : languageRead(chosen, market);
  const [opened] = useState(follow ?? language);
  const openedWords = use(loadWords(opened));
  const [now, setNow] = useState({ language: opened, words: openedWords });

  /** The last one asked for wins: a file can come after the person chose again. */
  const asked = useRef(opened);
  const followed = useRef(follow);
  /** A signed-in person's choices here that have not come back as `follow` yet, the oldest first. */
  const sent = useRef<UiLanguage[]>([]);
  /** Where the page returns when a person signs out: never to that person's language. */
  const resting = useRef(language);

  const turnTo = useCallback(async (next: UiLanguage): Promise<boolean> => {
    asked.current = next;
    const words = await loadWords(next);
    if (asked.current !== next) return false;
    setNow((before) => (before.language === next ? before : { language: next, words }));
    return true;
  }, []);

  const setLanguage = useCallback(
    async (next: UiLanguage) => {
      if (followed.current !== null) sent.current.push(next);
      if (!(await turnTo(next))) return;
      if (followed.current === null) resting.current = next;
      onChosen(next);
    },
    [turnTo, onChosen],
  );

  useEffect(() => {
    if (followed.current === follow) return;
    followed.current = follow;
    // `indexOf` is -1 for a change made elsewhere: it clears the list, and the page follows it.
    const back = follow === null ? -1 : sent.current.indexOf(follow);
    sent.current = back === -1 ? [] : sent.current.slice(back + 1);
    // An earlier choice, saved only now: the person has chosen again since.
    if (sent.current.length > 0) return;
    // The page keeps the language it has when the file does not come.
    turnTo(follow ?? resting.current).catch(() => undefined);
  }, [follow, turnTo]);

  const reader = useMemo<Reader>(
    () => ({
      ...translatorOf({ ...now, market }),
      market,
      languages: languagesOffered(market),
      setLanguage,
    }),
    [now, market, setLanguage],
  );
  return <ReaderContext.Provider value={reader}>{children}</ReaderContext.Provider>;
}

export function useReader(): Reader {
  const reader = useContext(ReaderContext);
  if (reader === null) throw new Error('useT and useReader need a LanguageProvider round the app');
  return reader;
}

/** The words: `const t = useT(); t('timeline.today')`. */
export function useT(): Translator['t'] {
  return useReader().t;
}
