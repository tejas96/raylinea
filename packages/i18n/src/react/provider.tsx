'use client';
import type { UiLanguage } from '@raylinea/contracts';
import { type FormatPack, languageRead, languagesOffered } from '@raylinea/domain';
import { type ReactNode, use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { wordsScript } from '../carried-words';
import { loadPack, loadWords, type Pack } from '../load-words';
import type { PreparedWords } from '../prepared';
import { bringHere, type Seat, SeatContext, useSeat } from './seat';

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

  const [drawn] = useState(() => new Map<Pack, PreparedWords>());
  const turnTo = useCallback(
    async (next: UiLanguage): Promise<boolean> => {
      asked.current = next;
      // With the words of each part in view, or that part would go away until they are here.
      const [words] = await Promise.all([
        loadWords(next),
        ...[...drawn.keys()].map((pack) => loadPack(next, pack)),
      ]);
      if (asked.current !== next) return false;
      setNow((before) => (before.language === next ? before : { language: next, words }));
      return true;
    },
    [drawn],
  );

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

  const seat = useMemo<Seat>(
    () => ({
      ...now,
      market,
      languages: languagesOffered(market),
      setLanguage,
      translators: new Map(),
      drawn,
    }),
    [now, market, setLanguage, drawn],
  );
  return <SeatContext.Provider value={seat}>{children}</SeatContext.Provider>;
}

/** Words of code that is on the page and not drawn yet: they come when `when` says it is quiet. */
export function useQuietWords(when: (act: () => void) => void): void {
  const { language } = useSeat();
  useEffect(() => bringHere(language, when), [language, when]);
}

/**
 * On the server: the words that were drawn since the last time it was asked, as a script that stands in
 * front of the part of the page that says them. `null` when there is nothing new.
 */
export function useCarriedWords(): () => string | null {
  const { language, drawn } = useSeat();
  const [sent] = useState(() => new Set<Pack>());
  return () => {
    const fresh = [...drawn].filter(([pack]) => !sent.has(pack));
    for (const [pack] of fresh) sent.add(pack);
    return fresh.length === 0
      ? null
      : fresh.map(([pack, words]) => wordsScript(language, pack, words)).join('');
  };
}
