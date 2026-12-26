'use client';
import type { BomPaper } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { recordReadOf } from './read';

/** A kept paper for the printer's page: signed-out, behind the renderer's short-lived grant. */
export function usePrintablePaper(
  paperId: string,
  grant: string,
): Exclude<Read<BomPaper>, { readonly kind: 'empty' }> {
  const { bomPaper } = useRepositories();
  const paper = useQuery({
    queryKey: queryKeys.paperPrint(paperId, grant),
    queryFn: ({ signal }) => bomPaper.print(paperId, grant, signal),
    enabled: paperId !== '' && grant !== '',
    // A paper never changes and the page is printed once: it is never read twice.
    staleTime: Number.POSITIVE_INFINITY,
  });
  return recordReadOf(paper);
}
