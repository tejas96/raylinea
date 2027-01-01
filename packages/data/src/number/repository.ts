import type { NumberSeriesChange } from '@raylinea/contracts';
import type { NumberKind } from '@raylinea/domain';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

/** How the papers of the company are numbered. */
export function createNumberRepository({ number }: ApiClient) {
  return {
    list: async (signal?: AbortSignal) =>
      (await answerOf(number.list({ fetchOptions: { signal } }), 200)).items,
    change: ({ kind, ...body }: NumberSeriesChange & { readonly kind: NumberKind }) =>
      answerOf(number.change({ params: { kind }, body }), 200),
  };
}
export type NumberRepository = ReturnType<typeof createNumberRepository>;
