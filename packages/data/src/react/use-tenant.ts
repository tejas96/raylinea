'use client';
import type { Tenant } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { useRecordRead } from './read';
import { useSession } from './use-session';

/** The company this session acts under: its name, market, currency and time zone. */
export function useTenant(): Exclude<Read<Tenant>, { kind: 'empty' }> {
  const tenantId = useSession().user?.tenant?.id ?? '';
  const repositories = useRepositories();
  return useRecordRead(
    useQuery({
      queryKey: queryKeys.tenant(tenantId),
      queryFn: ({ signal }) => repositories.tenant.me(signal),
      enabled: tenantId !== '',
    }),
  );
}
