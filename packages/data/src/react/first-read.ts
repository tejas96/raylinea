'use client';
import {
  type QueryClient,
  type QueryKey,
  type UseInfiniteQueryOptions,
  type UseQueryOptions,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { use } from 'react';
import { useDataLayer } from './context';

/**
 * **The first page leaves the server with its answers in it.** A read waits there, so the words that come
 * out of it are in the page before any code is; in the browser a read never waits. Every hook of this
 * package reads through here, so a new page has it by itself.
 */

/** How long one answer is waited for. After it the page goes without, and the browser asks for it. */
const PATIENCE_MS = 2_500;

/** One promise for each read of one page: React asks for the same one again when the answer is in. */
const waits = new WeakMap<QueryClient, Map<string, Promise<void>>>();

const pause = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

async function readOnce(
  client: QueryClient,
  queryKey: QueryKey,
  read: () => Promise<void>,
): Promise<void> {
  await Promise.race([read(), pause(PATIENCE_MS)]);
  if (client.getQueryState(queryKey)?.status === 'success') return;
  // The browser begins without this answer, so the page must too: it shows that it waits.
  await client.cancelQueries({ queryKey, exact: true });
  client.removeQueries({ queryKey, exact: true });
}

function useWaitOnServer(
  queryKey: QueryKey,
  isWanted: boolean,
  read: (client: QueryClient) => Promise<void>,
): void {
  const client = useQueryClient();
  const { isForFirstPage } = useDataLayer();
  if (!isForFirstPage || !isWanted) return;
  const ofPage = waits.get(client) ?? new Map<string, Promise<void>>();
  waits.set(client, ofPage);
  const name = JSON.stringify(queryKey);
  const wait = ofPage.get(name) ?? readOnce(client, queryKey, () => read(client));
  ofPage.set(name, wait);
  use(wait);
}

/** `inFirstPage: false` is for what the page can be read without, or what no page can carry. */
interface FirstRead {
  readonly inFirstPage?: boolean;
}

export function useRead<T>({
  inFirstPage = true,
  ...options
}: UseQueryOptions<T> & FirstRead & { readonly enabled?: boolean }) {
  const { queryKey, queryFn, enabled = true } = options;
  useWaitOnServer(queryKey, inFirstPage && enabled, (client) =>
    client.prefetchQuery({ queryKey, queryFn, retry: false }),
  );
  // biome-ignore lint/plugin/query-state: for the hooks of this package alone, which hand on a `Read`
  return useQuery(options);
}

type Feed<Page> = UseInfiniteQueryOptions<
  Page,
  Error,
  { pages: Page[]; pageParams: unknown[] },
  QueryKey,
  number
> & { readonly enabled?: boolean };

export function useReadFeed<Page>(options: Feed<Page>) {
  const { queryKey, queryFn, enabled = true, initialPageParam, getNextPageParam } = options;
  useWaitOnServer(queryKey, enabled, (client) =>
    client.prefetchInfiniteQuery({
      ...{ queryKey, queryFn, initialPageParam, getNextPageParam },
      retry: false,
    }),
  );
  // biome-ignore lint/plugin/query-state: for the hooks of this package alone, which hand on a `Read`
  return useInfiniteQuery(options);
}
