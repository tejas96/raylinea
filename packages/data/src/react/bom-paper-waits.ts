import type { PaperFile } from '@raylinea/contracts';
import { RequestCancelledError, RequestTimeoutError } from '../errors/errors';

/** What a press for a paper waits for, and how it ends when the press is let go. */

/**
 * How often, and how many times, a file the server is still making is asked for again: a PDF is printed
 * some seconds after it is first asked for, and past half a minute the renderer is behind.
 */
const MADE_FILE_LOOK_MS = 3000;
const MADE_FILE_LOOKS = 10;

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

/** Asked for until it is there. */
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

/** How long a paper, or a sign, waits for what its design counts. */
const YEAR_WAIT_MS = 10_000;
const YEAR_LOOK_MS = 250;

/** Until the design's year is worked out, so its version has it; one that stays out is left out. */
export async function yearWorkedOut(coming: () => boolean, signal: AbortSignal): Promise<void> {
  const last = Date.now() + YEAR_WAIT_MS;
  while (coming() && Date.now() < last) await waited(YEAR_LOOK_MS, signal);
}
