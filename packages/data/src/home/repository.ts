import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

/** The first page and the counts in the menu. */
export function createHomeRepository({ home }: ApiClient) {
  return {
    read: (limit: number, signal?: AbortSignal) =>
      answerOf(home.read({ query: { limit }, fetchOptions: { signal } }), 200),
    waiting: async (signal?: AbortSignal) =>
      (await answerOf(home.waiting({ fetchOptions: { signal } }), 200)).items,
  };
}
export type HomeRepository = ReturnType<typeof createHomeRepository>;
