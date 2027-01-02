'use client';
import type { UiLanguage } from '@raylinea/contracts';
import type { FormatPack } from '@raylinea/domain';
import { createElement, Fragment, type ReactNode, use, useCallback, useMemo } from 'react';
import { loadPack, type Pack } from '../load-words';
import type { RichWords } from '../made/words';
import type { PreparedWords } from '../prepared';
import type { RichNamesIn, Translate, Translator } from '../translator';
import { addHere, translatorIn, useSeat } from './seat';

/** The reader's language and the company's market: one provider has both, so they cannot disagree. */
export interface Reader<Area extends Pack = never> extends Translator<Area> {
  /** `null` until a company is known. */
  readonly market: FormatPack | null;
  /** What a person chooses from here. */
  readonly languages: readonly UiLanguage[];
  /**
   * The person's own choice. It loads that language's files, and the page stays as it is meanwhile; it
   * rejects, and nothing changes, when they do not come.
   */
  readonly setLanguage: (next: UiLanguage) => Promise<void>;
}

type Wrap = (words: ReactNode) => ReactNode;
type RichValues<Values> = {
  [Name in keyof Values]: Values[Name] extends 'tag' ? Wrap : Values[Name];
};
type SayRich<Area extends Pack> = <Name extends RichNamesIn<Area>>(
  name: Name,
  values: RichValues<RichWords[Name]>,
) => ReactNode;

/** The hooks that know the words of some parts of the product, and the common ones. */
export interface AreaWords<Area extends Pack> {
  /** The words: `const t = useT(); t('timeline.today')`. */
  readonly useT: () => Translate<Area>;
  readonly useReader: () => Reader<Area>;
  /** Bold or a link inside: `rich('terms.read', { link: (words) => <a href="…">{words}</a> })`. */
  readonly useRich: () => SayRich<Area>;
}

/** The parts as children of one element, so none needs a key. */
const lineOf = (parts: readonly ReactNode[]): ReactNode => createElement(Fragment, null, ...parts);

/**
 * The words of one part of the product, for the code that says them: a feature calls it once, in its own
 * `words.ts`. The page waits for their file as for its own code, and the first page carries them.
 */
export function areaWords<Area extends Pack = never>(...packs: readonly Area[]): AreaWords<Area> {
  addHere(packs);

  function useTranslator(): Translator {
    const seat = useSeat();
    // All are asked for before one is waited for.
    const asked = packs.map((pack) => loadPack(seat.language, pack));
    const words: PreparedWords[] = [];
    for (const each of asked) words.push(use(each));
    packs.forEach((pack, place) => {
      const own = words[place];
      if (own !== undefined) seat.drawn.set(pack, own);
    });
    return translatorIn(seat, packs, words);
  }

  return {
    useT: () => useTranslator().t as Translate<Area>,
    useReader: () => {
      const { market, languages, setLanguage } = useSeat();
      const translator = useTranslator();
      return useMemo(
        () => ({ ...translator, market, languages, setLanguage }) as unknown as Reader<Area>,
        [translator, market, languages, setLanguage],
      );
    },
    useRich: () => {
      const { rich } = useTranslator();
      return useCallback<SayRich<Area>>(
        (name, values) => {
          const given = Object.entries(values).map(([key, value]) => [
            key,
            typeof value === 'function'
              ? (words: readonly ReactNode[]) => (value as Wrap)(lineOf(words))
              : value,
          ]);
          const say = rich as (name: string, values: object) => readonly ReactNode[];
          return lineOf(say(name, Object.fromEntries(given)));
        },
        [rich],
      );
    },
  };
}

/** The common words: what stands on every page. */
export const { useT, useReader, useRich } = areaWords();
