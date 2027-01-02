import { Global, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { LoggerErrorInterceptor } from 'nestjs-pino';
import { AccessGuard } from './auth/access.guard';
import { RefusalLog } from './auth/refusal-log';
import { SessionAdminRepository } from './auth/session.admin.repository';
import { SessionReader } from './auth/session-reader';
import { TryLimit } from './auth/tries';
import { TriesAdminRepository } from './auth/tries.admin.repository';
import { ClockActivityRegistration } from './clock/clock.activities';
import { ClockJobs } from './clock/clock-jobs';
import { CreationReplies } from './creation-key';
import { CompanyDb } from './db/company-db';
import { dbProviders, dbProviderTokens } from './db/db.providers';
import { DealSources } from './deal/deal-sources';
import { EventActivityRegistration } from './events/event.activities';
import { EventListeners } from './events/event-listeners';
import { FactSources } from './facts/fact-sources';
import { EnvelopeExceptionFilter } from './filters/envelope-exception.filter';
import { HomeLines, HomeSteps, WaitingCounts, Welcomes } from './home/home-sources';
import { MAILER } from './mail/mail.port';
import { mailProvider } from './mail/mail.providers';
import { NoticeRules } from './notices/notice-rules';
import { PersonalData } from './personal-data/personal-data';
import { SearchSources } from './search/search-sources';
import { ShareLinkAdminRepository } from './share-links/share-link.admin.repository';
import { ShareLinks } from './share-links/share-links';
import { Subjects } from './subjects/subjects';
import { OpenWork } from './work/open-work';

/** The lists a module adds its own lines to when it starts, so that no module edits another. */
const registries = [
  EventListeners,
  ClockJobs,
  NoticeRules,
  SearchSources,
  Subjects,
  OpenWork,
  FactSources,
  HomeSteps,
  HomeLines,
  DealSources,
  PersonalData,
  WaitingCounts,
  Welcomes,
];

/**
 * Cross-cutting providers, registered DECLARATIVELY: the guard here covers every future controller
 * without that module knowing it exists. Global: every repository needs the pools.
 */
@Global()
@Module({
  providers: [
    ...dbProviders,
    ...registries,
    CompanyDb,
    CreationReplies,
    SessionAdminRepository,
    SessionReader,
    TriesAdminRepository,
    TryLimit,
    ShareLinkAdminRepository,
    ShareLinks,
    EventActivityRegistration,
    ClockActivityRegistration,
    mailProvider,
    { provide: APP_GUARD, useClass: AccessGuard },
    { provide: APP_FILTER, useClass: EnvelopeExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: LoggerErrorInterceptor },
    { provide: APP_INTERCEPTOR, useClass: RefusalLog },
  ],
  exports: [
    ...dbProviderTokens,
    ...registries,
    CompanyDb,
    CreationReplies,
    SessionReader,
    TryLimit,
    ShareLinks,
    MAILER,
  ],
})
export class CommonModule {}
