import type {
  CatalogItemWire,
  OwnCatalogItemCreate,
  Paginated,
  ResolvedCatalogItemWire,
} from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { createCreationKeys } from '../client/creation-key';
import { bodyAt } from '../errors/errors';

/** The list's query as it is sent — strings and comma lists, before the server parses them. */
export type CatalogItemsAsk = NonNullable<
  NonNullable<Parameters<ApiClient['catalog']['items']>[0]>['query']
>;

/**
 * The tenant's catalog: the resolved list, an item's acts and the labelled
 * releases. Money fields arrive absent for a reader the server hides them from.
 */
export interface CatalogRepository {
  items(query: CatalogItemsAsk, signal?: AbortSignal): Promise<Paginated<ResolvedCatalogItemWire>>;
  item(id: string, signal?: AbortSignal): Promise<CatalogItemWire>;
  /**
   * An own SKU from one form. One key per body: a retried send makes one item, and a
   * changed body is a new create.
   */
  createItem(body: OwnCatalogItemCreate): Promise<CatalogItemWire>;
}

/** The types are INFERRED from the contract, never a hand-written copy of the response. */
export function createCatalogRepository(api: ApiClient): CatalogRepository {
  const itemKeys = createCreationKeys();
  return {
    items: (query, signal) =>
      bodyAt(() => api.catalog.items({ query, fetchOptions: { signal } }), 200),
    item: (id, signal) =>
      bodyAt(() => api.catalog.item({ params: { id }, fetchOptions: { signal } }), 200),
    async createItem(body) {
      const headers = itemKeys.headersFor(body);
      const created = await bodyAt(() => api.catalog.createItem({ body, headers }), 201);
      itemKeys.settle();
      return created;
    },
  };
}
