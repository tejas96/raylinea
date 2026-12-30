import type { BasisPaper, BasisPaperWrite, PaperFile } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { bodyAt, bodyOrRefusalAt } from '../errors/errors';
import { ofDesignAsSaved } from './bom-paper-repository';

/** The design basis report of a design, and the paper's PDF; `null`: it is still being made. */
export interface BasisPaperRepository {
  /** The same values, sent again on the same day, answer the same paper. */
  make(designId: string, body: BasisPaperWrite): Promise<BasisPaper>;
  pdf(designId: string, paperId: string, signal?: AbortSignal): Promise<PaperFile | null>;
  /** The paper for the printer's page: signed-out, the grant its whole authority. */
  print(paperId: string, grant: string, signal?: AbortSignal): Promise<BasisPaper>;
}

export function createBasisPaperRepository(api: ApiClient): BasisPaperRepository {
  const routes = api.basisPaper;
  return {
    make: async (id, body) =>
      ofDesignAsSaved(await bodyOrRefusalAt(() => routes.make({ params: { id }, body }), 200, 409)),
    pdf: async (id, paperId, signal) => {
      const made = await bodyAt(
        () => routes.pdf({ params: { id, paperId }, fetchOptions: { signal } }),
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
