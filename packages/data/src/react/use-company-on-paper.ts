'use client';
import type { DrawingsAbout } from '@raylinea/contracts';
import { companyAddress, companyLetters } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { useRecordRead } from './read';
import { useFileLink } from './use-file-link';
import { useTenantId } from './use-tenant-id';

/** The company as the head of its papers says it, and the picture of its logo. */
export function useCompanyOnPaper(wanted: boolean): {
  /** `null` until it is read. */
  readonly company: DrawingsAbout['company'];
  readonly logoUrl: string | null;
  /** The company is on its way. */
  readonly coming: boolean;
  /** Reads it again; `null` where it did not fail. */
  readonly retry: (() => void) | null;
} {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const query = useQuery({
    queryKey: queryKeys.settings.onPaper(tenantId),
    queryFn: ({ signal }) => repositories.settings.onPaper(signal),
    enabled: wanted && tenantId !== '',
  });
  const read = useRecordRead(query);
  const data = read.kind === 'ready' ? read.value : null;
  const logoUrl = useFileLink(tenantId, data?.logoFileId ?? null, wanted);
  const company = useMemo(
    () =>
      data && {
        name: data.companyName,
        address: companyAddress(data, ', ') || null,
        letters: companyLetters(data.companyName),
      },
    [data],
  );
  return {
    ...{ company, logoUrl, coming: read.kind === 'loading' },
    retry: read.kind === 'failed' ? read.retry : null,
  };
}
