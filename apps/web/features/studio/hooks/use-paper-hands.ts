'use client';
import type { PaperAsk, PaperHands, ResultNote } from '@raylinea/data/react';
import { type MeasurementSystem, PAPER_LANGUAGE } from '@raylinea/domain';
import {
  bomFiguresOf,
  bomPaperOf,
  createTranslator,
  marketNamesOf,
  studioCanvasWords,
} from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { resultNoteSentences } from '../result-note-said';
import { paperTaker } from './paper-taker';
import { wiringFiguresOf } from './use-wiring-figures';

/** What makes the list short: each reader is told. The rest is what the company has to put right in its design. */
const SHORT: ReadonlySet<ResultNote['kind']> = new Set(['not_done', 'failed', 'left']);

/** The device's part of a paper: its words in the papers' own language, and the file saved or sent on. */
export function usePaperHands(units: MeasurementSystem): (use: PaperAsk['use']) => PaperHands {
  const format = useFormat();
  return (use) => ({
    write: async ({ bom, bought, notes, ...asked }) => {
      const { t } = await createTranslator(PAPER_LANGUAGE);
      const words = studioCanvasWords(t);
      const say = wiringFiguresOf(format, units, marketNamesOf(format.pack, PAPER_LANGUAGE));
      return bomPaperOf(t, bomFiguresOf(format.pack, PAPER_LANGUAGE), bom, bought, {
        ...asked,
        notes: notes
          .filter(({ kind }) => asked.reader === 'office' || SHORT.has(kind))
          .flatMap((note) => resultNoteSentences(note, words, say)),
      });
    },
    ...paperTaker(use),
  });
}
