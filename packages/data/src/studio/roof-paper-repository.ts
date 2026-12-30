import type { PaperFile, RoofPaper, RoofPaperWrite } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { bodyAt, bodyOrRefusalAt } from '../errors/errors';
import { ofDesignAsSaved } from './bom-paper-repository';

/** The roof certificates of a design, one for each building, and their files; `null`: still being made. */
export interface RoofPaperRepository {
  /** The newest made for each roof, the newest first: the first with a roof of a building is the one it has. */
  list(designId: string, signal?: AbortSignal): Promise<readonly RoofPaper[]>;
  /** A design that was saved elsewhere since, or a building that has a newer one, is `DesignMovedOnError`. */
  make(designId: string, body: RoofPaperWrite): Promise<RoofPaper>;
  /** The certificate that was signed on paper, where there is one; else the PDF. */
  file(designId: string, paperId: string, signal?: AbortSignal): Promise<PaperFile | null>;
  /** The paper for the printer's page: signed-out, the grant its whole authority. */
  print(paperId: string, grant: string, signal?: AbortSignal): Promise<RoofPaper>;
}

export function createRoofPaperRepository(api: ApiClient): RoofPaperRepository {
  const routes = api.roofPaper;
  return {
    list: async (id, signal) => {
      const kept = await bodyAt(
        () => routes.list({ params: { id }, fetchOptions: { signal } }),
        200,
      );
      return kept.papers;
    },
    make: async (id, body) =>
      ofDesignAsSaved(await bodyOrRefusalAt(() => routes.make({ params: { id }, body }), 200, 409)),
    file: async (id, paperId, signal) => {
      const made = await bodyAt(
        () => routes.file({ params: { id, paperId }, fetchOptions: { signal } }),
        200,
      );
      return made.download;
    },
    print: (paperId, grant, signal) =>
      bodyAt(
        () => routes.print({ params: { paperId }, query: { grant }, fetchOptions: { signal } }),
        200,
      ),
  };
}
