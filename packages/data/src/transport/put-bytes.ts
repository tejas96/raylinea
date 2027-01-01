import { InvalidResponseError } from '../errors/errors';
import { openRequestDeadline } from './deadline';

/** A phone on a weak network sends three megabytes in less. */
const UPLOAD_TIMEOUT_MS = 120_000;

/** Sends bytes to a link the api signed. The store is not ours: no cookie goes with them. */
export async function putBytes(
  { url, headers }: { readonly url: string; readonly headers: Record<string, string> },
  body: ArrayBuffer,
  callerSignal?: AbortSignal,
): Promise<void> {
  const deadline = openRequestDeadline(callerSignal, UPLOAD_TIMEOUT_MS);
  let isStored: boolean;
  try {
    const answer = await fetch(url, {
      method: 'PUT',
      headers,
      body,
      credentials: 'omit',
      signal: deadline.signal,
    });
    isStored = answer.ok;
  } catch (error) {
    throw deadline.classify(error);
  } finally {
    deadline.release();
  }
  if (!isStored) throw new InvalidResponseError();
}
