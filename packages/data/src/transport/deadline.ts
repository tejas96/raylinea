import { bodyGrows } from '@raylinea/contracts';
import type { DataError } from '../errors/errors';
import {
  InvalidResponseError,
  NetworkError,
  RequestCancelledError,
  RequestTimeoutError,
} from '../errors/errors';

const DEFAULT_TIMEOUT_MS = 10_000;
/** A big design is 1 to 2 MB: on a line of 1 Mbit/s, its save or its read takes up to 17 seconds. */
const GROWING_TIMEOUT_MS = 60_000;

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
 * `release()` is unconditional: an un-cleared timer keeps a mobile app awake, and a listener
 * left on a long-lived caller signal accumulates one entry per request.
 */
export function openRequestDeadline(
  callerSignal: AbortSignal | null | undefined,
  route: Parameters<typeof bodyGrows>[0],
): RequestDeadline {
  const grows = bodyGrows(route);
  const timeoutMs = grows ? GROWING_TIMEOUT_MS : DEFAULT_TIMEOUT_MS;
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
      // Asked twice more, a dead line would show no word of it for three minutes.
      if (abortedBy === 'timeout') return new RequestTimeoutError(!grows);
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
