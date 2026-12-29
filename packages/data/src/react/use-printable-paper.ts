'use client';
import type { BomPaper, EnergyPaper } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { recordReadOf } from './read';

type Printable<Paper> = Exclude<Read<Paper>, { readonly kind: 'empty' }>;

/** A kept paper for the printer's page: signed-out, behind the renderer's short-lived grant. */
function usePrintable<Paper>(
  read: (paperId: string, grant: string, signal?: AbortSignal) => Promise<Paper>,
  paperId: string,
  grant: string,
): Printable<Paper> {
  const paper = useQuery({
    queryKey: queryKeys.paperPrint(paperId, grant),
    queryFn: ({ signal }) => read(paperId, grant, signal),
    enabled: paperId !== '' && grant !== '',
    // A paper never changes and the page is printed once: it is never read twice.
    staleTime: Number.POSITIVE_INFINITY,
  });
  return recordReadOf(paper);
}

/** A design's BOM. */
export const usePrintablePaper = (paperId: string, grant: string): Printable<BomPaper> =>
  usePrintable(useRepositories().bomPaper.print, paperId, grant);

/** A design's year. */
export const usePrintableEnergyPaper = (paperId: string, grant: string): Printable<EnergyPaper> =>
  usePrintable(useRepositories().energyPaper.print, paperId, grant);
