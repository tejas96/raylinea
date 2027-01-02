import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

/** What a person writes to whoever runs the product. */
export function createSupportRepository({ support }: ApiClient) {
  return {
    messages: async (signal?: AbortSignal) =>
      (await answerOf(support.list({ fetchOptions: { signal } }), 200)).items,
    write: (body: { text: string; page: string | null }) => answerOf(support.write({ body }), 200),
  };
}
export type SupportRepository = ReturnType<typeof createSupportRepository>;
