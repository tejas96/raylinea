import { notifyManager, QueryCache, QueryClient } from '@tanstack/react-query';
import { pageReads } from '../cache/keys';
import { ApiError, DataError } from '../errors/errors';

const MAX_QUERY_RETRIES = 2;

/**
 * Query defaults live HERE — one definition.
 *
 * Retry is a NAMED policy, not a count. `retry: 1` retried everything: a 403 was re-sent to
 * be refused again, a validation failure was re-submitted, and a user who navigated away had
 * their cancelled request re-issued. Only a transient failure is worth repeating, and only a
 * read: `DataError.retryable` is set at construction by the layer that knows which it is
 * (network, timeout, 5xx — never cancellation, never a declared 4xx, never the long timeout of a
 * route whose body grows). Mutations never retry, because this layer cannot know whether the
 * first attempt reached the server.
 */
function queryRetryPolicy(failureCount: number, error: unknown): boolean {
  return failureCount < MAX_QUERY_RETRIES && error instanceof DataError && error.retryable;
}

/** The session ended or the role changed meanwhile: who is signed in, and what they may, is asked again. */
const isDoorShut = (error: unknown) =>
  error instanceof ApiError && (error.status === 401 || error.status === 403);

// Before the app's own state is drawn, or a page is drawn for the last company and reads for the next one.
notifyManager.setScheduler(queueMicrotask);

export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (isDoorShut(error)) void client.invalidateQueries({ queryKey: pageReads.me().key });
      },
    }),
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: queryRetryPolicy, staleTime: 30_000 },
    },
  });
  return client;
}
