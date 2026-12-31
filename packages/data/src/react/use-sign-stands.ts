'use client';
import { DESIGN_SIGN_KINDS } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { useTenantId } from './use-tenant-id';

/**
 * Whether a sign counts for the design as this opening found it; `null` while that is asked. Where it cannot be read
 * none is known of.
 */
export function useSignStands(designId: string, ready: boolean): boolean | null {
  const { designSign } = useRepositories();
  const tenantId = useTenantId();
  const { data, isFetchedAfterMount } = useQuery({
    queryKey: queryKeys.studio.signs(tenantId, designId),
    queryFn: ({ signal }) => designSign.signs(designId, signal),
    enabled: tenantId !== '' && ready,
    // Asked at each opening: a sign given or taken back since the last one counts.
    staleTime: 0,
  });
  if (!isFetchedAfterMount) return null;
  return (
    data !== undefined && DESIGN_SIGN_KINDS.some((kind) => data.signs[kind].state === 'approved')
  );
}
