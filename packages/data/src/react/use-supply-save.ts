'use client';
import type { DesignDetail, SaveSite } from '@raylinea/contracts';
import { type SiteSeen, SUPPLY_PHASES, type SupplyPhase } from '@raylinea/domain';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../cache/keys';
import { useAction } from './action';
import { useRepositories } from './context';
import { useTenantId } from './use-tenant-id';

/** What the Wiring step may tell of a site's supply. */
export type SupplyTold = Partial<Pick<SaveSite, 'supplyPhase' | 'sanctionedLoadKw'>>;

/** The phases a site's meter has, as this release knows them; `null` while nobody told. */
export const supplyPhaseOf = (site: DesignDetail['site'] | null): SupplyPhase | null =>
  SUPPLY_PHASES.find((phase) => phase === site?.supplyPhase) ?? null;

/** The whole site as it was read, with what was told; `null` before it has a pin. */
function saveOf({ site, design }: DesignDetail, told: SupplyTold): SaveSite | null {
  const { pin } = site;
  if (pin === null) return null;
  const { name, address, area, utilityOperator, sanctionedLoadKw } = site;
  const { mount } = design;
  const facts = { name, address, area, utilityOperator, sanctionedLoadKw };
  const seen: SiteSeen = { ...facts, pin, supplyPhase: site.supplyPhase, mount };
  return {
    ...facts,
    ...{ pin, mount: mount === 'ground' ? 'ground' : 'roof', supplyPhase: supplyPhaseOf(site) },
    ...told,
    ...{ seen, capturedAt: new Date().toISOString() },
  };
}

/** The meter's phases and the allowed load, told in the studio and kept with the site (`T-M05-006`). */
export function useSupplySave(designId: string, detail: DesignDetail | null) {
  const repositories = useRepositories();
  const queryClient = useQueryClient();
  const tenantId = useTenantId();
  const key = queryKeys.studio.design(tenantId, designId);
  const save = useAction((body: SaveSite) => repositories.studio.saveSite(designId, body), {
    onDone: async (saved) => {
      queryClient.setQueryData(key, saved);
      const { leadId } = saved.subject;
      await queryClient.invalidateQueries({ queryKey: queryKeys.crm.lead(tenantId, leadId) });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.studio.leadDesigns(tenantId, leadId),
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.proposals.lists(tenantId) });
    },
    // Someone saved the site since it was read, or only the answer was lost: it is read again.
    onFailed: () => void queryClient.invalidateQueries({ queryKey: key }),
  });
  return {
    pending: save.pending,
    failed: save.failure !== null,
    tell: (told: SupplyTold) => {
      const body = detail === null ? null : saveOf(detail, told);
      if (body !== null) void save.run(body);
    },
  };
}
