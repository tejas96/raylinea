import type {
  DesignProposal,
  DesignProposalAnswer,
  DesignProposalWrite,
  KeepHouse,
  KeepHouse3d,
  KeepSun,
} from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { bodyAt, bodyOrRefusalsAt } from '../errors/errors';
import { DesignMovedOnError } from './bom-paper-repository';
import { DesignActRefusedError } from './studio-repository';

/** The proposal a design has, and the one act that makes it, opens it, or fills it again. */
export interface DesignProposalRepository {
  read(designId: string, signal?: AbortSignal): Promise<DesignProposal>;
  /**
   * A design saved elsewhere since it was counted, or a proposal changed since it was looked at, leaves as
   * `DesignMovedOnError`; a closed lead's, or a design with no panels, as `DesignActRefusedError`.
   */
  make(designId: string, body: DesignProposalWrite): Promise<DesignProposalAnswer>;
  /** The pictures of the house as that version of the design has it; one that has its own keeps those. */
  keepHouse(designId: string, versionId: string, body: KeepHouse): Promise<void>;
  /** The sun on its panels, in numbers and pictures; kept as the house's pictures are, and apart from them. */
  keepSun(designId: string, versionId: string, body: KeepSun): Promise<void>;
  /** The house in 3D for its customer to turn; kept the same way. */
  keepHouse3d(designId: string, versionId: string, body: KeepHouse3d): Promise<void>;
}

export function createDesignProposalRepository(api: ApiClient): DesignProposalRepository {
  const routes = api.designProposal;
  const at = (id: string) => ({ params: { id } });
  return {
    read: (id, signal) => bodyAt(() => routes.read({ ...at(id), fetchOptions: { signal } }), 200),
    make: async (id, body) => {
      const answer = await bodyOrRefusalsAt(
        () => routes.make({ ...at(id), body }),
        200,
        [409, 422],
      );
      if (answer.answered) return answer.body;
      const { refused } = answer;
      if (refused.status === 422) {
        const { facts, message, code } = refused.body.error;
        throw new DesignActRefusedError(facts.refusal, message, code);
      }
      throw new DesignMovedOnError(refused.body.error.message, refused.body.error.code);
    },
    keepHouse: async (id, versionId, body) => {
      await bodyAt(() => routes.keepHouse({ params: { id, versionId }, body }), 200);
    },
    keepSun: async (id, versionId, body) => {
      await bodyAt(() => routes.keepSun({ params: { id, versionId }, body }), 200);
    },
    keepHouse3d: async (id, versionId, body) => {
      await bodyAt(() => routes.keepHouse3d({ params: { id, versionId }, body }), 200);
    },
  };
}
