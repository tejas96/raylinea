import type { BomPaper, BomPaperWrite, PaperFile } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { ApiError, bodyAt, bodyOrRefusalAt } from '../errors/errors';

/** The design was saved elsewhere since the list was counted: a paper of it would not be the design's. */
export class DesignMovedOnError extends ApiError {
  constructor(message: string, code: string) {
    super(409, message, { code });
    this.name = 'DesignMovedOnError';
  }
}

/** A design's BOM on paper, and the paper's files; `null`: the file is still being made. */
export interface BomPaperRepository {
  /** The same list with the same signs, sent again on the same day, answers the same paper. */
  make(designId: string, body: BomPaperWrite): Promise<BomPaper>;
  pdf(designId: string, paperId: string, signal?: AbortSignal): Promise<PaperFile | null>;
  excel(designId: string, paperId: string, signal?: AbortSignal): Promise<PaperFile | null>;
  /** The paper for the printer's page: signed-out, the grant its whole authority. */
  print(paperId: string, grant: string, signal?: AbortSignal): Promise<BomPaper>;
}

export function createBomPaperRepository(api: ApiClient): BomPaperRepository {
  const routes = api.bomPaper;
  const at = (id: string, paperId: string) => ({ params: { id, paperId } });
  return {
    make: async (id, body) => {
      const answer = await bodyOrRefusalAt(() => routes.make({ params: { id }, body }), 201, 409);
      if (!answer.answered) {
        const { message, code } = answer.refusal.error;
        throw new DesignMovedOnError(message, code);
      }
      return answer.body;
    },
    pdf: async (id, paperId, signal) => {
      const made = await bodyAt(
        () => routes.pdf({ ...at(id, paperId), fetchOptions: { signal } }),
        200,
      );
      return made.download;
    },
    excel: async (id, paperId, signal) => {
      const made = await bodyAt(
        () => routes.excel({ ...at(id, paperId), fetchOptions: { signal } }),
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
