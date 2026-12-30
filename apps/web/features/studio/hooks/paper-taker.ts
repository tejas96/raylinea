import type { PaperFile } from '@raylinea/contracts';
import { documentBytesAt } from '@raylinea/data';
import type {
  DrawingsPaperAsk,
  DrawingsPaperScreen,
  PaperTaker,
  PaperUse,
} from '@raylinea/data/react';
import { saveFile } from '../../../lib/save-file';
import { shareFile } from '../../../lib/share-file';
import { fileToPhone, inPhoneWebView } from '../../../lib/web-view-host';

/** The browser's share sheet, or with a press too long ago the next one's. */
async function sendHere({ url, name, type }: PaperFile, signal: AbortSignal) {
  const file = new File([await documentBytesAt(url, signal)], name, { type });
  if (signal.aborted || (await shareFile(file))) return null;
  return async () => {
    if (!(await shareFile(file))) throw new Error('the browser takes no press to share a file');
  };
}

/** The device's part of a paper's file: it is saved, or sent on. */
export const paperTaker = (use: PaperUse): PaperTaker => ({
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

/** A press for the drawings on paper, or for a file of them. */
export const drawingsTakeOf =
  ({ moves }: Pick<DrawingsPaperScreen, 'moves'>) =>
  (ask: DrawingsPaperAsk) =>
    moves.take(ask, paperTaker(ask.use));
