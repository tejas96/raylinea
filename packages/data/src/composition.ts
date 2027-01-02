import { type AuthRepository, createAuthRepository } from './auth/repository';
import { createApiClient } from './client/client';
import {
  type CompanyPapersRepository,
  createCompanyPapersRepository,
} from './company/papers-repository';
import { type CompanyRepository, createCompanyRepository } from './company/repository';
import { createEventRepository, type EventRepository } from './event/repository';
import { createFactRepository, type FactRepository } from './fact/repository';
import { createFileRepository, type FileRepository } from './file/repository';
import { createHomeRepository, type HomeRepository } from './home/repository';
import { createMarketRepository, type MarketRepository } from './market/repository';
import { createNumberRepository, type NumberRepository } from './number/repository';
import { createProfileRepository, type ProfileRepository } from './profile/repository';
import { createRoleRepository, type RoleRepository } from './role/repository';
import { createSearchRepository, type SearchRepository } from './search/repository';
import { createSupportRepository, type SupportRepository } from './support/repository';
import { createTaskRepository, type TaskRepository } from './task/repository';
import { createTeamRepository, type TeamRepository } from './team/repository';
import { createTransport, type TransportConfig } from './transport/transport';

/** Every repository an app can reach. One entry per contract router. */
export interface Repositories {
  auth: AuthRepository;
  company: CompanyRepository;
  companyPapers: CompanyPapersRepository;
  event: EventRepository;
  fact: FactRepository;
  file: FileRepository;
  home: HomeRepository;
  market: MarketRepository;
  number: NumberRepository;
  profile: ProfileRepository;
  role: RoleRepository;
  search: SearchRepository;
  support: SupportRepository;
  task: TaskRepository;
  team: TeamRepository;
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
    company: createCompanyRepository(api),
    companyPapers: createCompanyPapersRepository(api),
    event: createEventRepository(api),
    fact: createFactRepository(api),
    file: createFileRepository(api),
    home: createHomeRepository(api),
    market: createMarketRepository(api),
    number: createNumberRepository(api),
    profile: createProfileRepository(api),
    role: createRoleRepository(api),
    search: createSearchRepository(api),
    support: createSupportRepository(api),
    task: createTaskRepository(api),
    team: createTeamRepository(api),
  };
}
