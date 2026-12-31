import { type AuthRepository, createAuthRepository } from './auth/repository';
import {
  type CatalogImportRepository,
  createCatalogImportRepository,
} from './catalog/import-repository';
import { type CatalogRepository, createCatalogRepository } from './catalog/repository';
import { createApiClient } from './client/client';
import { createFileRepository, type FileRepository } from './file/repository';
import { createInvitationRepository, type InvitationRepository } from './invitation/repository';
import { createMarketRepository, type MarketRepository } from './market/repository';
import { createOnboardingRepository, type OnboardingRepository } from './onboarding/repository';
import { createTenantRepository, type TenantRepository } from './tenant/repository';
import type { TokenStorage } from './transport/storage';
import {
  type BlockedSignals,
  createTransport,
  type ReaderLanguage,
  type SessionSignals,
  type UpgradeSignals,
} from './transport/transport';
import { createUserRepository, type UserRepository } from './user/repository';

/** Every repository an app can reach. One entry per contract router. */
export interface Repositories {
  auth: AuthRepository;
  catalog: CatalogRepository;
  catalogImport: CatalogImportRepository;
  file: FileRepository;
  invitation: InvitationRepository;
  market: MarketRepository;
  onboarding: OnboardingRepository;
  tenant: TenantRepository;
  user: UserRepository;
}

type RepositoryRegistryConfig = { baseUrl: string } & (
  | { mode: 'browser'; session: SessionSignals; language: ReaderLanguage; blocked: BlockedSignals }
  | {
      mode: 'mobile';
      storage: TokenStorage;
      language: ReaderLanguage;
      appVersion: string;
      session: SessionSignals;
      upgrade: UpgradeSignals;
      blocked: BlockedSignals;
    }
);

/**
 * The ONE place a transport, a client and a repository are wired together — internal on
 * purpose. `createDataLayer` is the one public door onto it, so an app is never handed a raw
 * client or transport factory, and adding a repository is one edit.
 */
export function createRepositoryRegistry(config: RepositoryRegistryConfig): Repositories {
  const transport =
    config.mode === 'mobile'
      ? createTransport({
          mode: 'mobile',
          storage: config.storage,
          language: config.language,
          appVersion: config.appVersion,
          baseUrl: config.baseUrl,
          session: config.session,
          upgrade: config.upgrade,
          blocked: config.blocked,
        })
      : createTransport({
          mode: 'browser',
          baseUrl: config.baseUrl,
          session: config.session,
          language: config.language,
          blocked: config.blocked,
        });
  const api = createApiClient(config.baseUrl, transport);
  return {
    auth: createAuthRepository(api),
    catalog: createCatalogRepository(api),
    catalogImport: createCatalogImportRepository(api),
    file: createFileRepository(api),
    invitation: createInvitationRepository(api),
    market: createMarketRepository(api),
    onboarding: createOnboardingRepository(api),
    tenant: createTenantRepository(api),
    user: createUserRepository(api),
  };
}
