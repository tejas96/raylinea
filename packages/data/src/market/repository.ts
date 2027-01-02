import type { Market } from '@raylinea/contracts';
import { type MarketPack, parseStoredPack } from '@raylinea/domain';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';
import { InvalidResponseError } from '../errors/errors';

export interface PackAt {
  readonly marketCode: string;
  /** Of the general pack only this one of its countries. */
  readonly country?: string | undefined;
}

/** A market's published pack: platform reference data anyone may read. */
export interface MarketRepository {
  /** The countries the product works in now. */
  list(signal?: AbortSignal): Promise<readonly Market[]>;
  /** The current version. The contract leaves its keys opaque, so domain reads them here, whole. */
  currentPack(at: PackAt, signal?: AbortSignal): Promise<MarketPack>;
}

/** The types are INFERRED from the contract, never a hand-written copy of the response. */
export function createMarketRepository(api: ApiClient): MarketRepository {
  return {
    list: async (signal) =>
      (await answerOf(api.market.list({ fetchOptions: { signal } }), 200)).items,
    async currentPack({ marketCode, country }, signal) {
      const { market, revision, publishedAt, version, ...pack } = await answerOf(
        api.marketPack.current({
          params: { marketCode },
          query: { country },
          fetchOptions: { signal },
        }),
        200,
      );
      const read = parseStoredPack({ market, revision, publishedAt, pack });
      if (!read.ok) throw new InvalidResponseError();
      return read.pack;
    },
  };
}
