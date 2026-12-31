import type { HandoverPaper, HandoverPaperWrite, PaperFile } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { bodyAt, bodyOrRefusalAt } from '../errors/errors';
import { ofDesignAsSaved } from './bom-paper-repository';

/** The papers that go with a plant once it is built, and the PDF of each; `null`: it is still being made. */
export interface HandoverPaperRepository {
  /** The same ask, sent again on the same day, answers the same paper. */
  make(designId: string, body: HandoverPaperWrite): Promise<HandoverPaper>;
  pdf(designId: string, paperId: string, signal?: AbortSignal): Promise<PaperFile | null>;
  /** The paper for the printer's page: signed-out, the grant its whole authority. */
  print(paperId: string, grant: string, signal?: AbortSignal): Promise<HandoverPaper>;
}

export function createHandoverPaperRepository(api: ApiClient): HandoverPaperRepository {
  const routes = api.handoverPaper;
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
