'use client';
import { type DesignSignKind, type DrawingPage, papersOfSign } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import type { ApprovalScreen } from './approval-view';
import { useRepositories } from './context';
import { useRecordRead } from './read';
import { useTenantId } from './use-tenant-id';

const NONE: readonly DrawingPage[] = [];

/** The sheets of one sign; `null`: it names none, or nobody looks. */
function useSheetsOf(designId: string, signId: string | null) {
  const { drawingsPaper } = useRepositories();
  const tenantId = useTenantId();
  const on = signId !== null && tenantId !== '';
  const read = useRecordRead(
    useQuery({
      queryKey: queryKeys.studio.signedSheets(tenantId, designId, signId ?? ''),
      queryFn: ({ signal }) => drawingsPaper.signedSheets(designId, signId ?? '', signal),
      enabled: on,
      staleTime: Number.POSITIVE_INFINITY,
    }),
  );
  return on ? read : null;
}

type SheetsRead = ReturnType<typeof useSheetsOf>;

/** Of a kept set only the sheets that wait for this sign today, as the server takes them. */
const ownOf = (kind: DesignSignKind, read: SheetsRead): readonly DrawingPage[] => {
  if (read?.kind !== 'ready') return NONE;
  const own = new Set<DrawingPage['code']>(papersOfSign(kind));
  return read.value.sheets.filter(({ code }) => own.has(code));
};

/** The sheets that the signs of a design name, as they were signed: with them a screen shows what its papers do. */
export function useSignedSheets(
  designId: string,
  named: ApprovalScreen['named'],
): {
  readonly sheets: readonly DrawingPage[];
  readonly coming: boolean;
  /** Reads them again; `null` where they did not fail. */
  readonly retry: (() => void) | null;
} {
  const steel = useSheetsOf(designId, named?.steel ?? null);
  const electric = useSheetsOf(designId, named?.electric ?? null);
  const sheets = useMemo(
    () => [...ownOf('steel', steel), ...ownOf('electric', electric)],
    [steel, electric],
  );
  const reads = [steel, electric].flatMap((read) => read ?? []);
  const failed = reads.flatMap((read) => (read.kind === 'failed' ? [read.retry] : []));
  return {
    sheets,
    coming: reads.some((read) => read.kind === 'loading'),
    retry:
      failed.length === 0
        ? null
        : () => {
            for (const retry of failed) retry();
          },
  };
}
