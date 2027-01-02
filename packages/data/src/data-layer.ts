import type { Repositories } from './composition';
import { repositoriesLater } from './repositories-later';
import type { ReaderLanguage, ServerCaller } from './transport/transport';
import { NOBODY_SHOWN, type ShownSeat } from './transport/window-seat';

export type { Repositories } from './composition';
export type { ServerCaller } from './transport/transport';

export interface DataLayerConfig {
  baseUrl: string;
  /** The mount's language as each call leaves, sent as `Accept-Language`. */
  language: ReaderLanguage;
  /** Set on a server that draws the first page for somebody. */
  caller?: ServerCaller;
}

export interface DataLayer {
  repositories: Repositories;
  /** From now on each call says whom this window shows. */
  showsSeat: (seat: ShownSeat) => void;
  /** Brings in the code of the calls, before the first of them. */
  warm: () => void;
  /** Whether it reads on a server, for the page of one person. */
  isForFirstPage: boolean;
}

/**
 * Called ONCE per app, at the root, and on a server once for each page. Apps never construct a
 * repository, a client or a transport themselves — they supply only what is genuinely their own.
 */
export function createDataLayer(config: DataLayerConfig): DataLayer {
  let shown = NOBODY_SHOWN;
  const seat: ShownSeat = {
    memberId: () => shown.memberId(),
    onMoved: (isWrite) => shown.onMoved(isWrite),
    onRights: (mark) => shown.onRights(mark),
  };
  return {
    ...repositoriesLater(async () => {
      const { createRepositoryRegistry } = await import('./composition.js');
      return createRepositoryRegistry({ ...config, seat });
    }),
    showsSeat: (next) => {
      shown = next;
    },
    isForFirstPage: config.caller !== undefined,
  };
}
