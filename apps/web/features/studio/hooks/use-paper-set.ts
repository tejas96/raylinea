'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  awaitedOf,
  type DrawingsShown,
  type PaperList,
  type PaperSetAsk,
  paperAskOf,
  paperListOf,
  type ResultScreen,
} from '@raylinea/data/react';
import { type DrawnSheet, type MeasurementSystem, SITE_LOAD_MAX_KW } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { usePaperHands } from './use-paper-hands';
import { useRoofHouses } from './use-roof-houses';

export interface PaperSetFacts {
  readonly result: Pick<
    ResultScreen,
    'moves' | 'size' | 'drawings' | 'paperSet' | 'roofPapers' | 'approval' | 'afterBuild'
  >;
  readonly print: NonNullable<DrawingsShown['print']>;
  readonly shown: Pick<DrawingsShown, 'wiring' | 'views' | 'canRetry' | 'unread'>;
  /** Every sheet of the design; `null` until they are made. */
  readonly sheets: readonly DrawnSheet[] | null;
  readonly words: StudioCanvasWords;
  readonly units: MeasurementSystem;
  /** Why no drawing can go on a paper now; `null`: it can. */
  readonly off: TranslatedText | null;
}

export interface PaperSetSeen {
  /** `null` until the sheets are made. */
  readonly list: PaperList | null;
  /** The signs that the drawings of this reader wait for. */
  readonly awaits: ReturnType<typeof awaitedOf>;
  /** The ticked papers; `null`: none is. */
  readonly ask: Omit<PaperSetAsk, 'use'> | null;
  /** Why no paper can be asked for now; `null`: one can. */
  readonly off: TranslatedText | null;
  readonly take: (use: PaperSetAsk['use']) => void;
}

/** Why the ticked papers have to wait. */
function waitsFor(
  list: PaperList,
  ask: Omit<PaperSetAsk, 'use'> | null,
  { result: { paperSet }, words, off }: Pick<PaperSetFacts, 'result' | 'words' | 'off'>,
  wrongLoad: TranslatedText,
): TranslatedText | null {
  // It is not kept, so the papers would say the load of before it.
  if (paperSet.company.load.wrong) return wrongLoad;
  // A certificate that is not read yet would be left out, and nobody told.
  if (list.roofsComing) return words.bom.counting;
  if (ask === null) return words.paperSet.none;
  if (ask.drawings.length > 0) {
    if (off !== null) return off;
    if (list.viewsComing) return words.drawings.viewsComing;
  }
  const isCounting =
    (ask.bom && paperSet.bom === 'coming') || (ask.energy && paperSet.energy === 'coming');
  return isCounting ? words.bom.counting : null;
}

/** The papers of the reader that is picked, which of them are ticked, and the press that takes them. */
export function usePaperSetSeen(facts: PaperSetFacts): PaperSetSeen {
  const { result, print, shown, sheets, words, units, off } = facts;
  const { paperSet: set, roofPapers, size, afterBuild } = result;
  const stage = shown.unread.includes('stage') ? null : (afterBuild.said?.onSheets ?? null);
  const { reader } = print;
  const format = useFormat();
  const wrongLoad = words.paperSet.company.loadWrong(format.number(SITE_LOAD_MAX_KW));
  const roofs = useRoofHouses(roofPapers.shown, units, true);
  const hands = usePaperHands(units);
  const awaits = awaitedOf(print, set);
  const list =
    sheets === null
      ? null
      : paperListOf({
          ...{ reader, sheets, set, wiring: shown.wiring, waits: awaits !== null },
          viewsComing: shown.views.coming,
          roofs: { ...roofs, shown: roofPapers.shown },
          plant: { has: size.panels > 0, isBuilt: stage && stage !== 'approval' },
        });
  const ask = list && paperAskOf(list, reader, set.choice);
  return {
    ...{ list, awaits, ask },
    off: list === null ? (off ?? words.drawings.making) : waitsFor(list, ask, facts, wrongLoad),
    take: (use) => {
      // On a phone a tap leaves the field that is being typed in as it is, and a load is told as its field is left.
      (document.activeElement as HTMLElement | null)?.blur();
      if (ask !== null) set.moves.take({ ...ask, use }, hands(use));
    },
  };
}
