import { createRepositoryRegistry, type Repositories } from './composition';
import { createSessionStore } from './session/store';
import type { SessionStore } from './session/types';
import type { ReaderLanguage, SessionSignals } from './transport/transport';

export type { Repositories } from './composition';

export interface DataLayerConfig {
  baseUrl: string;
  /** The mount's language as each call leaves. Required: unwired, every new account is English. */
  language: ReaderLanguage;
}

export interface DataLayer {
  repositories: Repositories;
  session: SessionStore;
}

/**
 * Called ONCE per app, at the root. Apps never construct a repository, a client or a
 * transport themselves — they supply only what is genuinely their own.
 */
export function createDataLayer(config: DataLayerConfig): DataLayer {
  /*
   * The transport is built INSIDE the registry, and the store is built from the registry's
   * repositories — so the two cannot be handed to each other directly. This relay is the knot:
   * the transport gets a stable object now and the store fills it in a line later. Until then
   * `couldHoldSession` answers true, which is the safe direction — a refresh that was not needed
   * costs one call, and one skipped wrongly would sign a person out mid-session. A loss or a
   * renewal reported before then has no store to move and nobody to read again.
   */
  let session: SessionStore | null = null;
  const signals: SessionSignals = {
    onSessionLost: (loss) => session?.signals.onSessionLost(loss),
    onSessionRenewed: () => session?.signals.onSessionRenewed(),
    couldHoldSession: () => session?.signals.couldHoldSession() ?? true,
  };

  const repositories = createRepositoryRegistry({
    baseUrl: config.baseUrl,
    language: config.language,
    session: signals,
  });
  session = createSessionStore({
    auth: repositories.auth,
    user: repositories.user,
    tenant: repositories.tenant,
    invitation: repositories.invitation,
    platform: 'web',
  });
  return { repositories, session };
}
