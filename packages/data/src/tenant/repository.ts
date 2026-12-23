import type {
  AssignRoles,
  CoachMarks,
  CreateTenant,
  JoinRequest,
  Member,
  MyMembership,
  Paginated,
  PaginationQuery,
  RequestedCompany,
  SessionProjection,
  Tenant,
  TenantOwners,
} from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { createCreationKeys } from '../client/creation-key';
import { normalizeClientError, toApiError } from '../errors/errors';

export interface SimilarTenant {
  tenantId: string;
  companyName: string;
  city: string;
}

/** Company signup, the tenant reads and role administration. */
export interface TenantRepository {
  create(input: CreateTenant): Promise<SessionProjection>;
  me(signal?: AbortSignal): Promise<Tenant>;
  members(query: PaginationQuery, signal?: AbortSignal): Promise<Paginated<Member>>;
  /** My own membership's first-run coach-mark count and who last set my roles. */
  myMembership(signal?: AbortSignal): Promise<MyMembership>;
  /** Raises that count; refused with `DOMAIN_RULE_VIOLATION` below the stored one. */
  updateMyMembership(body: CoachMarks): Promise<CoachMarks>;
  /** The company's EPC Owners by name, the first two and a count. */
  owners(signal?: AbortSignal): Promise<TenantOwners>;
  similar(companyName: string, city: string, signal?: AbortSignal): Promise<SimilarTenant[]>;
  /** Asks the oldest company with this name and city to add me; a repeat sends nothing new. */
  joinRequest(body: JoinRequest): Promise<RequestedCompany>;
  /** The whole set a person will hold, old → new; refused with `LAST_OWNER` when it would remove the last EPC Owner. */
  assignRoles(membershipId: string, roles: AssignRoles['roles']): Promise<Member>;
  /** Deactivated, never deleted; refused with `LAST_OWNER` for the last EPC Owner. */
  deactivate(membershipId: string): Promise<Member>;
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
    async myMembership(signal) {
      try {
        const res = await api.tenant.myMembership({ fetchOptions: { signal } });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async updateMyMembership(body) {
      try {
        const res = await api.tenant.updateMyMembership({ body });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async owners(signal) {
      try {
        const res = await api.tenant.owners({ fetchOptions: { signal } });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async members(query, signal) {
      try {
        const res = await api.tenant.members({ query, fetchOptions: { signal } });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async similar(companyName, city, signal) {
      try {
        const res = await api.tenant.similar({
          query: { companyName, city },
          fetchOptions: { signal },
        });
        if (res.status !== 200) throw toApiError(res);
        return res.body.items;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async joinRequest(body) {
      try {
        const res = await api.tenant.joinRequest({ body });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async assignRoles(membershipId, roles) {
      try {
        const res = await api.tenant.assignRoles({ params: { membershipId }, body: { roles } });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async deactivate(membershipId) {
      try {
        const res = await api.tenant.deactivateMember({ params: { membershipId } });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
  };
}
