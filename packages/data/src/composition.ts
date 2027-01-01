import { createApiClient } from './client/client';
import { createMarketRepository, type MarketRepository } from './market/repository';
import { createTransport, type TransportConfig } from './transport/transport';

/** Every repository an app can reach. One entry per contract router. */
export interface Repositories {
  market: MarketRepository;
}

/**
 * The ONE place a transport, a client and a repository are wired together — internal on
 * purpose. `createDataLayer` is the one public door onto it, so an app is never handed a raw
 * client or transport factory, and adding a repository is one edit.
 */
export function createRepositoryRegistry(config: TransportConfig): Repositories {
  const api = createApiClient(config.baseUrl, createTransport(config));
  return {
    market: createMarketRepository(api),
  };
}
