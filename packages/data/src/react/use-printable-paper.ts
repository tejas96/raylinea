'use client';
import type {
  BasisPaper,
  BomPaper,
  DrawingsPaper,
  EnergyPaper,
  HandoverPaper,
  RoofPaper,
} from '@raylinea/contracts';
import { drawsHandover, drawsWhole, type Read } from '@raylinea/domain';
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

/** A design basis report. */
export const usePrintableBasisPaper = (paperId: string, grant: string): Printable<BasisPaper> =>
  usePrintable(useRepositories().basisPaper.print, paperId, grant);

/** A roof certificate of a design. */
export const usePrintableRoofPaper = (paperId: string, grant: string): Printable<RoofPaper> =>
  usePrintable(useRepositories().roofPaper.print, paperId, grant);

/**
 * A paper that this release may not draw whole. A file is kept for good, so one with a part that a later release added
 * fails here, and a later print draws it right.
 */
const readWhole =
  <Paper>(
    read: (paperId: string, grant: string, signal?: AbortSignal) => Promise<Paper>,
    isWhole: (paper: Paper) => boolean,
  ) =>
  async (...ask: Parameters<typeof read>): Promise<Paper> => {
    const paper = await read(...ask);
    if (!isWhole(paper)) throw new Error('A later release made this paper.');
    return paper;
  };

/** The O&M manual, the test report or the work completion report of a design. */
export function usePrintableHandoverPaper(
  paperId: string,
  grant: string,
): Printable<HandoverPaper> {
  const { print } = useRepositories().handoverPaper;
  return usePrintable(
    readWhole(print, ({ tables }) => drawsHandover(tables)),
    paperId,
    grant,
  );
}

/** A design's drawings: every sheet, or the one that the grant is for. */
export function usePrintableDrawingsPaper(
  paperId: string,
  grant: string,
): Printable<DrawingsPaper> {
  const { print } = useRepositories().drawingsPaper;
  return usePrintable(
    readWhole(print, ({ sheets }) => drawsWhole(sheets)),
    paperId,
    grant,
  );
}
