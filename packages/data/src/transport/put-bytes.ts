import {
  type DataError,
  InvalidResponseError,
  NetworkError,
  RequestCancelledError,
  RequestTimeoutError,
} from '../errors/errors';

/** A phone on a weak network sends three megabytes in less. */
const UPLOAD_TIMEOUT_MS = 120_000;

export interface PutOptions {
  readonly signal?: AbortSignal;
  /** How much of it has left, from 0 to 1. */
  readonly onShare?: (share: number) => void;
}

/**
 * Sends bytes to a link the api signed. The store is not ours: no cookie goes with them. It is an
 * XMLHttpRequest, for `fetch` cannot tell how much of a file has left.
 */
export function putBytes(
  { url, headers }: { readonly url: string; readonly headers: Record<string, string> },
  body: ArrayBuffer,
  { signal, onShare }: PutOptions = {},
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const cancel = () => request.abort();
    const end = (error: DataError | null) => {
      signal?.removeEventListener('abort', cancel);
      if (error === null) resolve();
      else reject(error);
    };
    request.open('PUT', url);
    request.withCredentials = false;
    request.timeout = UPLOAD_TIMEOUT_MS;
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
    request.upload.onprogress = ({ loaded, total }) => {
      if (total > 0) onShare?.(loaded / total);
    };
    request.onload = () =>
      end(request.status >= 200 && request.status < 300 ? null : new InvalidResponseError());
    request.onerror = () => end(new NetworkError());
    request.ontimeout = () => end(new RequestTimeoutError());
    request.onabort = () => end(new RequestCancelledError());
    signal?.addEventListener('abort', cancel, { once: true });
    if (signal?.aborted === true) cancel();
    else request.send(body);
  });
}
