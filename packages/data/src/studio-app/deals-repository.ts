import type { DealRow, OpenedDesign } from '@raylinea/contracts';
import type { StudioClient } from '../client/client';
import { bodyAt } from '../errors/errors';

/** The deals that a product sent to the separate studio, for the person who reads. */
export interface StudioDealsRepository {
  /** The open ones, newest first, narrowed by a part of the customer's name, the site's name or the phone. */
  list(
    ask: { readonly q?: string; readonly limit: number },
    signal?: AbortSignal,
  ): Promise<DealRow[]>;
  /** The deal's newest design, or its first one made now. */
  openDesign(dealId: string): Promise<OpenedDesign>;
}

/** The types are INFERRED from the contract, never a hand-written copy of the response. */
export function createStudioDealsRepository(api: StudioClient): StudioDealsRepository {
  return {
    list: async (ask, signal) => {
      const query = { ...ask, page: 1 };
      return (await bodyAt(() => api.deals.list({ query, fetchOptions: { signal } }), 200)).items;
    },
    openDesign: (id) => bodyAt(() => api.deals.design({ params: { id }, body: {} }), 200),
  };
}
