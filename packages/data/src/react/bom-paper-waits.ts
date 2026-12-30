import type { PaperFile } from '@raylinea/contracts';
import { RequestCancelledError, RequestTimeoutError } from '../errors/errors';
import { MADE_FILE_LOOK_MS, MADE_FILE_LOOKS } from './use-made-file';

/** What a press for a paper waits for, and how it ends when the press is let go. */

/** The file took longer than a person waits. */
export class LateError extends Error {}

/** Nothing more is done for a press that was let go. */
export function stillAsked(signal: AbortSignal): void {
  if (signal.aborted) throw new RequestCancelledError();
}

function waited(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const letGo = () => {
      clearTimeout(timer);
      reject(new RequestCancelledError());
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', letGo);
      resolve();
    }, ms);
    if (signal.aborted) letGo();
    else signal.addEventListener('abort', letGo, { once: true });
  });
}

/** The api holds an ask while the file is made, longer than the device waits for an answer: it is not there yet. */
function notYet(error: unknown): null {
  if (error instanceof RequestTimeoutError) return null;
  throw error;
}

/** Asked for until it is there: a PDF is printed some seconds after it is first asked for. */
export async function fileOnceMade(
  read: (signal: AbortSignal) => Promise<PaperFile | null>,
  signal: AbortSignal,
): Promise<PaperFile> {
  const wait = new AbortController();
  const end = () => wait.abort();
  const timer = setTimeout(end, MADE_FILE_LOOK_MS * MADE_FILE_LOOKS);
  signal.addEventListener('abort', end);
  try {
    for (;;) {
      const file = await read(wait.signal).catch(notYet);
      if (file !== null) return file;
      await waited(MADE_FILE_LOOK_MS, wait.signal);
    }
  } catch (error) {
    stillAsked(signal);
    throw wait.signal.aborted ? new LateError() : error;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', end);
  }
}

/** How long a paper, or a sign, waits for what its design counts, or for the site to be saved. */
const SETTLE_WAIT_MS = 10_000;
const SETTLE_LOOK_MS = 250;

/** Waits while it is `coming`, so the version has it; what has not come in that time is left out. */
export async function settledFrom(coming: () => boolean, signal: AbortSignal): Promise<void> {
  const last = Date.now() + SETTLE_WAIT_MS;
  while (coming() && Date.now() < last) await waited(SETTLE_LOOK_MS, signal);
}
