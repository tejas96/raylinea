import type {
  EnergyPaper,
  EnergyPaperAnswer,
  EnergyPaperWrite,
  PaperFile,
} from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { bodyAt, bodyOrRefusalAt } from '../errors/errors';
import { DesignMovedOnError } from './bom-paper-repository';

/** A design's year on paper, and the paper's PDF; `null`: it is still being made. */
export interface EnergyPaperRepository {
  /**
   * The same figures with the same page of the shade, sent again on the same day, answer the same paper; or the
   * pictures of the shade are wanted first.
   */
  make(designId: string, body: EnergyPaperWrite): Promise<EnergyPaperAnswer>;
  pdf(designId: string, paperId: string, signal?: AbortSignal): Promise<PaperFile | null>;
  /** The paper for the printer's page: signed-out, the grant its whole authority. */
  print(paperId: string, grant: string, signal?: AbortSignal): Promise<EnergyPaper>;
}

export function createEnergyPaperRepository(api: ApiClient): EnergyPaperRepository {
  const routes = api.energyPaper;
  return {
    make: async (id, body) => {
      const answer = await bodyOrRefusalAt(() => routes.make({ params: { id }, body }), 200, 409);
      if (!answer.answered) {
        const { message, code } = answer.refusal.error;
        throw new DesignMovedOnError(message, code);
      }
      return answer.body;
    },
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
