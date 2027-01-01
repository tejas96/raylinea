import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

export function createSearchRepository({ search }: ApiClient) {
  return {
    find: async (text: string, signal?: AbortSignal) =>
      (await answerOf(search.find({ query: { text }, fetchOptions: { signal } }), 200)).items,
  };
}
export type SearchRepository = ReturnType<typeof createSearchRepository>;
