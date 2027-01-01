import { type AuthRepository, createAuthRepository } from './auth/repository';
import { createApiClient } from './client/client';
import { createFileRepository, type FileRepository } from './file/repository';
import { createInvitationRepository, type InvitationRepository } from './invitation/repository';
import { createMarketRepository, type MarketRepository } from './market/repository';
import { createTenantRepository, type TenantRepository } from './tenant/repository';
import { createTransport, type TransportConfig } from './transport/transport';
import { createUserRepository, type UserRepository } from './user/repository';

/** Every repository an app can reach. One entry per contract router. */
export interface Repositories {
  auth: AuthRepository;
  file: FileRepository;
  invitation: InvitationRepository;
  market: MarketRepository;
  tenant: TenantRepository;
  user: UserRepository;
}

/**
 * The ONE place a transport, a client and a repository are wired together — internal on
 * purpose. `createDataLayer` is the one public door onto it, so an app is never handed a raw
 * client or transport factory, and adding a repository is one edit.
 */
export function createRepositoryRegistry(config: TransportConfig): Repositories {
  const api = createApiClient(config.baseUrl, createTransport(config));
  return {
    auth: createAuthRepository(api),
    file: createFileRepository(api),
    invitation: createInvitationRepository(api),
    market: createMarketRepository(api),
    tenant: createTenantRepository(api),
    user: createUserRepository(api),
  };
}
