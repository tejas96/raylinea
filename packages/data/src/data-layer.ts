import { createRepositoryRegistry, type Repositories } from './composition';
import type { ReaderLanguage } from './transport/transport';
import { NOBODY_SHOWN, type ShownSeat } from './transport/window-seat';

export type { Repositories } from './composition';

export interface DataLayerConfig {
  baseUrl: string;
  /** The mount's language as each call leaves, sent as `Accept-Language`. */
  language: ReaderLanguage;
}

export interface DataLayer {
  repositories: Repositories;
  /** From now on each call says whom this window shows. */
  showsSeat: (seat: ShownSeat) => void;
}

/**
 * Called ONCE per app, at the root. Apps never construct a repository, a client or a
 * transport themselves — they supply only what is genuinely their own.
 */
export function createDataLayer(config: DataLayerConfig): DataLayer {
  let shown = NOBODY_SHOWN;
  const seat: ShownSeat = {
    memberId: () => shown.memberId(),
    onMoved: (isWrite) => shown.onMoved(isWrite),
    onRights: (mark) => shown.onRights(mark),
  };
  return {
    repositories: createRepositoryRegistry({ ...config, seat }),
    showsSeat: (next) => {
      shown = next;
    },
  };
}
