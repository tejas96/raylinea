import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuditModule } from '@raylinea/server/audit';
import { SessionGuard } from '@raylinea/server/auth/session.guard';
import { CommonModule } from '@raylinea/server/common.module';
import { FileModule } from '@raylinea/server/file';
import { healthModule } from '@raylinea/server/health';
import { pinoHttpOptions } from '@raylinea/server/logging';
import { MarketModule } from '@raylinea/server/market';
import { TemporalModule } from '@raylinea/server/temporal/temporal.module';
import { CatalogModule } from '@raylinea/studio-server/catalog';
import { CustomerLinkModule } from '@raylinea/studio-server/customer-link';
import { ProposalsModule } from '@raylinea/studio-server/proposals';
import { SavedPartsModule } from '@raylinea/studio-server/saved-parts';
import { SettingsModule } from '@raylinea/studio-server/settings';
import { StudioModule } from '@raylinea/studio-server/studio';
import { TsRestModule } from '@ts-rest/nest';
import { LoggerModule } from 'nestjs-pino';
import { CardsModule } from './modules/cards/cards.public';
import { StudioCompanyModule } from './modules/company/company.public';
import { DealsModule } from './modules/deals/deals.public';
import { AccessGuard, SessionModule } from './modules/session/session.public';
import { UsageModule } from './modules/usage/usage.public';

/**
 * The studio's own server: the modules that Raylinea's server mounts too, and five of its own in
 * place of the CRM, the sign-in and the plans. `cards` takes what a product sends, `session` lends a
 * token and reads it, `deals` answers for the deals behind the studio's door, `company` says who a
 * person is, `usage` keeps the ledger of what was used. What is not here is a 404: leads, projects, bills, the team, notices.
 */
@Module({
  imports: [
    LoggerModule.forRoot({ pinoHttp: pinoHttpOptions }),
    TsRestModule.register({ isGlobal: true, validateResponses: true }),
    CommonModule,
    TemporalModule,
    healthModule('raylinea-studio-api'),
    MarketModule,
    SessionModule,
    UsageModule,
    AuditModule,
    FileModule,
    SettingsModule,
    CatalogModule,
    StudioCompanyModule,
    DealsModule,
    CardsModule,
    ProposalsModule,
    StudioModule,
    SavedPartsModule,
    CustomerLinkModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: SessionGuard },
    // Second, so the person is known.
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class AppModule {}
