'use client';
import type { UiLanguage } from '@raylinea/contracts';
import { useCallback } from 'react';
import { loadPack, type Pack } from '../load-words';
import { type Translator, translatorOf } from '../translator';
import { useSeat } from './seat';

/**
 * Words for somebody else, in their own language: a message that a person sends to a customer. Their files
 * come when the message is made.
 */
export function useWordsFor<Area extends Pack>(
  ...packs: readonly Area[]
): (language: UiLanguage) => Promise<Translator<Area>> {
  const { market, words: common } = useSeat();
  const names = packs.join();
  return useCallback(
    async (language) => {
      const words = await Promise.all(
        names.split(',').map((pack) => loadPack(language, pack as Pack)),
      );
      return translatorOf({
        language,
        market,
        words: [...words, common],
      }) as unknown as Translator<Area>;
    },
    [names, market, common],
  );
}
