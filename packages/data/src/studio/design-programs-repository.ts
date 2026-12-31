import type { PaperFile } from '@raylinea/contracts';
import type { ProgramFile } from '@raylinea/domain';
import type { ApiClient } from '../client/client';
import { bodyAt } from '../errors/errors';

/** A design as files for other programs. */
export interface DesignProgramsRepository {
  /** Of the version that this drawings paper is of; `null`: the file is still being made. */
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
      return (await bodyAt(() => routes.file(ask), 200)).download;
    },
  };
}
