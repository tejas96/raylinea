import type { DesignStage, DesignStageWrite, SiteChangesWrite } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { bodyAt, bodyOrRefusalAt } from '../errors/errors';
import { ofDesignAsSaved } from './bom-paper-repository';

/**
 * What the drawings of a design are for, and the changes on the site that a person wrote. A write names the line that
 * it was written over: where somebody wrote another one since, or saved the design, it is `DesignMovedOnError`.
 */
export interface DesignStageRepository {
  stage(designId: string, signal?: AbortSignal): Promise<DesignStage>;
  say(designId: string, body: DesignStageWrite): Promise<DesignStage>;
  /** The whole list. */
  writeChanges(designId: string, body: SiteChangesWrite): Promise<DesignStage>;
}

export function createDesignStageRepository(api: ApiClient): DesignStageRepository {
  const routes = api.designStage;
  const at = (id: string) => ({ params: { id } });
  return {
    stage: (id, signal) => bodyAt(() => routes.read({ ...at(id), fetchOptions: { signal } }), 200),
    say: async (id, body) =>
      ofDesignAsSaved(await bodyOrRefusalAt(() => routes.say({ ...at(id), body }), 200, 409)),
    writeChanges: async (id, body) =>
      ofDesignAsSaved(
        await bodyOrRefusalAt(() => routes.siteChanges({ ...at(id), body }), 200, 409),
      ),
  };
}
