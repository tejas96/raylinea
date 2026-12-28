'use client';
import type { PaperFile } from '@raylinea/contracts';
import { documentBytesAt } from '@raylinea/data';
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
import { saveFile } from '../../../lib/save-file';
import { shareFile } from '../../../lib/share-file';
import { fileToPhone, inPhoneWebView } from '../../../lib/web-view-host';
import { resultNoteSentences } from '../result-note-said';
import { wiringFiguresOf } from './use-wiring-figures';

/** What makes the list short: each reader is told. The rest is what the company has to put right in its design. */
const SHORT: ReadonlySet<ResultNote['kind']> = new Set(['not_done', 'failed', 'left']);

/** The browser's share sheet, or with a press too long ago the next one's. */
async function sendHere({ url, name, type }: PaperFile, signal: AbortSignal) {
  const file = new File([await documentBytesAt(url, signal)], name, { type });
  if (signal.aborted || (await shareFile(file))) return null;
  return async () => {
    if (!(await shareFile(file))) throw new Error('the browser takes no press to share a file');
  };
}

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
    take: async (file, signal, refused) => {
      if (inPhoneWebView()) {
        await fileToPhone(use === 'send' ? 'send-file' : 'save-file', file, signal);
        return null;
      }
      if (use === 'send') return sendHere(file, signal);
      saveFile(file.url, refused);
      return null;
    },
  });
}
