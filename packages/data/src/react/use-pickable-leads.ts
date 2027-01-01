'use client';
import type { LeadSummary } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { readOf } from './read';
import { useTenantId } from './use-tenant-id';

/** A customer that a proposal can start on, as the picker lists it. */
export type PickableLead = Pick<LeadSummary, 'id' | 'name' | 'city' | 'segment'> & {
  /** The separate studio lists the site's name in place of the number. */
  readonly siteName: string | null;
  readonly phoneE164: string | null;
};

const PICKER_PAGE = 20;

/** The reader's leads — in the separate studio, the deals its product sent — newest first, by what is typed. */
export function usePickableLeads(query: string, open: boolean) {
  const { leads, studioDeals } = useRepositories();
  const tenantId = useTenantId();
  const q = query.trim();
  const ask = { limit: PICKER_PAGE, ...(q === '' ? {} : { q }) };
  const found = useQuery({
    queryKey: queryKeys.crm.startable(tenantId, ask),
    queryFn: async ({ signal }): Promise<readonly PickableLead[]> => {
      if (studioDeals !== null) {
        const deals = await studioDeals.list(ask, signal);
        return deals.map((deal) => ({ ...deal, name: deal.customerName, phoneE164: null }));
      }
      const { items } = await leads.list({ ...ask, page: 1 }, signal);
      return items.map((lead) => ({ ...lead, siteName: null }));
    },
    enabled: tenantId !== '' && open,
  });
  return {
    /** Customers are added in the product: there is no form for a new one here. */
    fromProduct: studioDeals !== null,
    rows: found.data ?? [],
    read: readOf(found) satisfies Read<readonly PickableLead[]>,
  };
}
