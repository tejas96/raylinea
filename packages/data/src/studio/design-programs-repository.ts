import type { PaperFile } from '@raylinea/contracts';
import type { ProgramFile } from '@raylinea/domain';
import type { ApiClient } from '../client/client';
import { bodyOrRefusalAt } from '../errors/errors';
import { ofDesignAsSaved } from './bom-paper-repository';

/** A design as files for other programs. */
export interface DesignProgramsRepository {
  /**
   * Of the version that this drawings paper is of; `null`: the file is still being made. A number that PVsyst wants and
   * another person took away since is `DesignMovedOnError`.
   */
  file(
    designId: string,
    paperId: string,
    program: ProgramFile,
    signal?: AbortSignal,
  ): Promise<PaperFile | null>;
}

export function createDesignProgramsRepository(api: ApiClient): DesignProgramsRepository {
  const routes = api.designPrograms;
  return {
    file: async (id, paperId, program, signal) => {
      const ask = { params: { id, paperId, program }, fetchOptions: { signal } };
      return ofDesignAsSaved(await bodyOrRefusalAt(() => routes.file(ask), 200, 422)).download;
    },
  };
}
