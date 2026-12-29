import type { DrawingsPaper, DrawingsPaperWrite, PaperFile } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { bodyAt, bodyOrRefusalAt } from '../errors/errors';
import { ofDesignAsSaved } from './bom-paper-repository';

/** A design's drawings on paper, and the paper's files; `null`: the file is still being made. */
export interface DrawingsPaperRepository {
  /** The same sheets with the same frame, made again by the same person on the same day, are the same paper. */
  make(designId: string, body: DrawingsPaperWrite): Promise<DrawingsPaper>;
  pdf(designId: string, paperId: string, signal?: AbortSignal): Promise<PaperFile | null>;
  /** All sheets as one CAD file. */
  dxf(designId: string, paperId: string, signal?: AbortSignal): Promise<PaperFile | null>;
  /** The picture of the sheet at this place in the set, from 1. */
  sheetPng(
    designId: string,
    paperId: string,
    sheet: number,
    signal?: AbortSignal,
  ): Promise<PaperFile | null>;
  /** The paper for the printer's page: signed-out, the grant its whole authority. */
  print(paperId: string, grant: string, signal?: AbortSignal): Promise<DrawingsPaper>;
}

export function createDrawingsPaperRepository(api: ApiClient): DrawingsPaperRepository {
  const routes = api.drawingsPaper;
  return {
    make: async (id, body) =>
      ofDesignAsSaved(await bodyOrRefusalAt(() => routes.make({ params: { id }, body }), 200, 409)),
    pdf: async (id, paperId, signal) => {
      const ask = { params: { id, paperId }, fetchOptions: { signal } };
      return (await bodyAt(() => routes.pdf(ask), 200)).download;
    },
    dxf: async (id, paperId, signal) => {
      const ask = { params: { id, paperId }, fetchOptions: { signal } };
      return (await bodyAt(() => routes.dxf(ask), 200)).download;
    },
    sheetPng: async (id, paperId, sheet, signal) => {
      const ask = { params: { id, paperId, sheet }, fetchOptions: { signal } };
      return (await bodyAt(() => routes.sheetPng(ask), 200)).download;
    },
    print: (paperId, grant, signal) =>
      bodyAt(
        () => routes.print({ params: { paperId }, query: { grant }, fetchOptions: { signal } }),
        200,
      ),
  };
}
