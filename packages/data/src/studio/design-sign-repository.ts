import {
  DESIGN_SIGN_REFUSED,
  type DesignSigns,
  type DesignSignWrite,
  type SignAskWrite,
  type VersionDrawing,
} from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { ApiError, bodyAt, bodyOrRefusalAt, bodyOrRefusalsAt } from '../errors/errors';
import { DesignMovedOnError } from './bom-paper-repository';

/** The server did not take a sign or an ask: `refusal` says which part of it a person has to change. */
export class SignRefusedError extends ApiError {
  constructor(
    readonly refusal: string,
    message: string,
  ) {
    super(422, message, { code: DESIGN_SIGN_REFUSED });
    this.name = 'SignRefusedError';
  }
}

/** The two signs of a design, who is asked to give them, and the drawing a sign was given on. */
export interface DesignSignRepository {
  signs(designId: string, signal?: AbortSignal): Promise<DesignSigns>;
  /**
   * Signs, sends back or takes a sign back; a design that was
   * saved elsewhere or sent back since, or a sign that is not the newest any more, is `DesignMovedOnError`.
   */
  sign(designId: string, body: DesignSignWrite): Promise<DesignSigns>;
  ask(designId: string, body: SignAskWrite): Promise<DesignSigns>;
  versionDrawing(designId: string, version: number, signal?: AbortSignal): Promise<VersionDrawing>;
}

export function createDesignSignRepository(api: ApiClient): DesignSignRepository {
  const routes = api.designSign;
  const at = (id: string) => ({ params: { id } });
  return {
    signs: (id, signal) => bodyAt(() => routes.signs({ ...at(id), fetchOptions: { signal } }), 200),
    sign: async (id, body) => {
      const answer = await bodyOrRefusalsAt(
        () => routes.sign({ ...at(id), body }),
        201,
        [409, 422],
      );
      if (answer.answered) return answer.body;
      const { refused } = answer;
      if (refused.status === 422) {
        const { facts, message } = refused.body.error;
        throw new SignRefusedError(facts.refusal, message);
      }
      throw new DesignMovedOnError(refused.body.error.message, refused.body.error.code);
    },
    ask: async (id, body) => {
      const answer = await bodyOrRefusalAt(() => routes.ask({ ...at(id), body }), 201, 422);
      if (answer.answered) return answer.body;
      const { facts, message } = answer.refusal.error;
      throw new SignRefusedError(facts.refusal, message);
    },
    versionDrawing: (id, number, signal) =>
      bodyAt(
        () => routes.versionDrawing({ params: { id, number }, fetchOptions: { signal } }),
        200,
      ),
  };
}
