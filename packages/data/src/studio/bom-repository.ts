import type {
  BomCostAsk,
  BomItemsWire,
  BomItemWrite,
  BomMoneyWire,
  BomRateChanged,
  BomRateWrite,
  MemberRef,
} from '@raylinea/contracts';
import type { StandingTerms } from '@raylinea/domain';
import type { ApiClient } from '../client/client';
import { ApiError, bodyAt, bodyOrRefusalsAt } from '../errors/errors';
import { actRefusal } from './studio-repository';

/** A rate of the BOM that was changed elsewhere first: who, where that is known, which term, and what stands now. */
export class BomRateChangedError extends ApiError {
  constructor(
    readonly by: MemberRef | null,
    readonly now: StandingTerms,
    readonly changed: BomRateChanged,
    message: string,
    code: string,
  ) {
    super(409, message, { code });
    this.name = 'BomRateChangedError';
  }
}

/** What a design's BOM costs to buy, and the company's own items: the only calls that name them. */
export interface BomRepository {
  /**
   * What the counted lines of the BOM cost to buy, in the order asked. Asked only for a person with the
   * catalog's price right: anyone else is refused.
   */
  cost(id: string, ask: BomCostAsk, signal?: AbortSignal): Promise<BomMoneyWire>;
  /** A rate, a tax or a supplier of the BOM; one that was changed elsewhere first is a `BomRateChangedError`. */
  setRate(id: string, body: BomRateWrite): Promise<void>;
  /** The company's own items for new designs, and the ones its people typed before. */
  items(signal?: AbortSignal): Promise<BomItemsWire>;
  setItem(body: BomItemWrite): Promise<void>;
}

export function createBomRepository(api: ApiClient): BomRepository {
  const at = (id: string) => ({ params: { id } });
  return {
    cost: (id, ask, signal) =>
      bodyAt(() => api.bomRates.cost({ ...at(id), body: ask, fetchOptions: { signal } }), 200),
    setRate: async (id, body) => {
      const answer = await bodyOrRefusalsAt(
        () => api.bomRates.setRate({ ...at(id), body }),
        204,
        [409, 422],
      );
      if (answer.answered) return;
      const { refused } = answer;
      if (refused.status === 422) throw actRefusal(refused.body.error);
      const { facts, message, code } = refused.body.error;
      throw new BomRateChangedError(facts.by, facts.now, facts.changed, message, code);
    },
    items: (signal) => bodyAt(() => api.bomRates.items({ fetchOptions: { signal } }), 200),
    setItem: async (body) => {
      await bodyAt(() => api.bomRates.setItem({ body }), 204);
    },
  };
}
