'use client';
import type { UiLanguage } from '@raylinea/contracts';
import type { FormatPack } from '@raylinea/domain';
import { createContext, useContext } from 'react';
import { loadPack, type Pack } from '../load-words';
import type { PreparedWords } from '../prepared';
import { type Translator, translatorOf } from '../translator';

/** What the provider holds for every part under it, in one language. */
export interface Seat {
  readonly language: UiLanguage;
  /** What every page says. */
  readonly words: PreparedWords;
  readonly market: FormatPack | null;
  readonly languages: readonly UiLanguage[];
  readonly setLanguage: (next: UiLanguage) => Promise<void>;
  /** One translator for each set of parts, so a hook hands out the same one each time. */
  readonly translators: Map<string, Translator>;
  /** The parts that were drawn here: a change of language brings theirs first, and a page carries them. */
  readonly drawn: Map<Pack, PreparedWords>;
}

export const SeatContext = createContext<Seat | null>(null);

export function useSeat(): Seat {
  const seat = useContext(SeatContext);
  if (seat === null) throw new Error('useT and useReader need a LanguageProvider round the app');
  return seat;
}

export function translatorIn(
  seat: Seat,
  packs: readonly Pack[],
  words: readonly PreparedWords[],
): Translator {
  const key = packs.join();
  const before = seat.translators.get(key);
  if (before !== undefined) return before;
  const made = translatorOf({ ...seat, words: [seat.words, ...words] });
  seat.translators.set(key, made);
  return made;
}

/** Parts whose code is here, drawn or not. */
const here = new Set<Pack>();
const listeners = new Set<() => void>();

export function addHere(packs: readonly Pack[]): void {
  const before = here.size;
  for (const pack of packs) here.add(pack);
  if (here.size > before) for (const tell of listeners) tell();
}

/** Brings the words of code that is here and not drawn yet, and of code that comes later. */
export function bringHere(language: UiLanguage, when: (act: () => void) => void): () => void {
  const bring = () =>
    when(() => {
      for (const pack of here) loadPack(language, pack).catch(() => undefined);
    });
  bring();
  listeners.add(bring);
  return () => void listeners.delete(bring);
}
