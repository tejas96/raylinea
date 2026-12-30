import { PAPER_UNREADABLE, type PaperFile, type PaperSetWrite } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { ApiError, bodyOrRefusalAt } from '../errors/errors';
import { ofDesignAsSaved } from './bom-paper-repository';

/** The file of `paper`, one of the set's, is locked or damaged, so there is no PDF of them all. */
export class PaperUnreadableError extends ApiError {
  constructor(
    message: string,
    readonly paper: string,
  ) {
    super(422, message, { code: PAPER_UNREADABLE });
    this.name = 'PaperUnreadableError';
  }
}

/** Papers of a design that go to one reader together, and their one PDF; `null`: it is still being made. */
export interface PaperSetRepository {
  /** The same papers named again answer the same set. A design saved between two of them is `DesignMovedOnError`. */
  make(designId: string, body: PaperSetWrite): Promise<{ readonly id: string }>;
  /** A set with a file that does not open is `PaperUnreadableError`. */
  pdf(designId: string, setId: string, signal?: AbortSignal): Promise<PaperFile | null>;
}

export function createPaperSetRepository(api: ApiClient): PaperSetRepository {
  const routes = api.paperSet;
  return {
    make: async (id, body) =>
      ofDesignAsSaved(await bodyOrRefusalAt(() => routes.make({ params: { id }, body }), 200, 409)),
    pdf: async (id, paperId, signal) => {
      const made = await bodyOrRefusalAt(
        () => routes.pdf({ params: { id, paperId }, fetchOptions: { signal } }),
        200,
        422,
      );
      if (made.answered) return made.body.download;
      const { message, facts } = made.refusal.error;
      throw new PaperUnreadableError(message, facts.paper);
    },
  };
}
