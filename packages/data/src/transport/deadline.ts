import type { DataError } from '../errors/errors';
import {
  InvalidResponseError,
  NetworkError,
  RequestCancelledError,
  RequestTimeoutError,
} from '../errors/errors';

const TIMEOUT_MS = 10_000;

interface RequestDeadline {
  /** The signal handed to fetch — aborts on caller cancellation OR on timeout. */
  signal: AbortSignal;
  /** Why the fetch failed, decided by WHO aborted rather than by the fetch error text. */
  classify(error: unknown): DataError;
  release(): void;
}

/**
 * Binds one request to a timeout and to the caller's signal, and remembers which of the two
 * fired. A rejected fetch says only "aborted" — asking the DOM afterwards cannot tell a user
 * navigating away from a server that never answered, and the two must not retry alike.
 * `release()` is unconditional: an un-cleared timer outlives its call, and a listener
 * left on a long-lived caller signal accumulates one entry per request.
 */
export function openRequestDeadline(
  callerSignal: AbortSignal | null | undefined,
  timeoutMs = TIMEOUT_MS,
): RequestDeadline {
  const controller = new AbortController();
  let abortedBy: 'caller' | 'timeout' | undefined;
  const cancelFromCaller = () => {
    abortedBy = 'caller';
    controller.abort();
  };
  callerSignal?.addEventListener('abort', cancelFromCaller, { once: true });
  const timer = setTimeout(() => {
    abortedBy = 'timeout';
    controller.abort();
  }, timeoutMs);

  return {
    signal: controller.signal,
    classify(error) {
      if (abortedBy === 'caller') return new RequestCancelledError();
      if (abortedBy === 'timeout') return new RequestTimeoutError();
      // A JSON body the server said was JSON and was not — a proxy error page, typically.
      if (error instanceof SyntaxError) return new InvalidResponseError();
      return new NetworkError();
    },
    release() {
      clearTimeout(timer);
      callerSignal?.removeEventListener('abort', cancelFromCaller);
    },
  };
}
