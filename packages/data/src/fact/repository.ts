import type { SubjectKind } from '@raylinea/domain';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

/** What is known of a record. */
export function createFactRepository({ fact }: ApiClient) {
  return {
    read: async (subjectKind: SubjectKind, subjectId: string, signal?: AbortSignal) => {
      const params = { subjectKind, subjectId };
      return (await answerOf(fact.read({ params, fetchOptions: { signal } }), 200)).facts;
    },
  };
}
export type FactRepository = ReturnType<typeof createFactRepository>;
