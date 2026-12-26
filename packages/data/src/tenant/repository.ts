import type { CreateTenant, SessionProjection, Tenant } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { createCreationKeys } from '../client/creation-key';
import { normalizeClientError, toApiError } from '../errors/errors';

/** Company signup, the tenant reads and role administration. */
export interface TenantRepository {
  create(input: CreateTenant): Promise<SessionProjection>;
  me(signal?: AbortSignal): Promise<Tenant>;
}

/** The types are INFERRED from the contract, never a hand-written copy of the response. */
export function createTenantRepository(api: ApiClient): TenantRepository {
  const creationKeys = createCreationKeys();
  return {
    async create(input) {
      try {
        const headers = creationKeys.headersFor(input);
        const res = await api.tenant.create({ body: input, headers });
        if (res.status !== 201) throw toApiError(res);
        creationKeys.settle();
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async me(signal) {
      try {
        const res = await api.tenant.me({ fetchOptions: { signal } });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
  };
}
