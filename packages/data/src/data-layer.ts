import { createRepositoryRegistry, type Repositories } from './composition';
import type { ReaderLanguage } from './transport/transport';

export type { Repositories } from './composition';

export interface DataLayerConfig {
  baseUrl: string;
  /** The mount's language as each call leaves, sent as `Accept-Language`. */
  language: ReaderLanguage;
}

export interface DataLayer {
  repositories: Repositories;
}

/**
 * Called ONCE per app, at the root. Apps never construct a repository, a client or a
 * transport themselves — they supply only what is genuinely their own.
 */
export function createDataLayer(config: DataLayerConfig): DataLayer {
  return { repositories: createRepositoryRegistry(config) };
}
