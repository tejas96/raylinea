import { MADE_DOCUMENT_MAX_BYTES } from '@raylinea/domain';
import {
  DataError,
  NetworkError,
  RequestCancelledError,
  RequestTimeoutError,
} from '../errors/errors';

/** What we make is small: past this the connection is as good as gone. */
const READ_MS = 60_000;

/**
 * The bytes of what we made, read at its short-lived address by a device that uses them itself: a document for its
 * share sheet, a house in 3D. The store takes no session and answers no envelope.
 */
export async function documentBytesAt(url: string, signal?: AbortSignal): Promise<Blob> {
  const ends = new AbortController();
  const end = () => ends.abort();
  const timer = setTimeout(end, READ_MS);
  signal?.addEventListener('abort', end);
  try {
    if (signal?.aborted) throw new RequestCancelledError();
    const answer = await fetch(url, { signal: ends.signal });
    if (!answer.ok) throw new DataError('The store did not give the file.', true, 'no_answer');
    heldTo(Number(answer.headers.get('content-length')));
    const bytes = await answer.blob();
    heldTo(bytes.size);
    return bytes;
  } catch (error) {
    if (error instanceof DataError) throw error;
    if (signal?.aborted) throw new RequestCancelledError();
    throw ends.signal.aborted ? new RequestTimeoutError() : new NetworkError();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', end);
  }
}

/** A device's memory holds what we make, and nothing larger that stands at such an address. */
function heldTo(size: number): void {
  if (size > MADE_DOCUMENT_MAX_BYTES) {
    throw new DataError('The file is larger than any we make.', false, 'unreadable_answer');
  }
}
