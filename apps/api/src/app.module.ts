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
import { SettingsRoutesModule } from '@raylinea/studio-server/settings';
import { StudioModule } from '@raylinea/studio-server/studio';
import { TsRestModule } from '@ts-rest/nest';
import { LoggerModule } from 'nestjs-pino';
import { AuthModule } from './modules/auth/auth.public';
import {
  BillingModule,
  BillingStateGuard,
  PlanLimitsModule,
} from './modules/billing/billing.public';
import { BillingNoticeModule } from './modules/billing/billing-notice.public';
import { InvoiceDocumentModule } from './modules/billing/invoice-document.public';
import { CompanySettingsModule } from './modules/company-settings/company-settings.public';
import { CrmModule } from './modules/crm/crm.public';
import { DashboardsModule } from './modules/dashboards/dashboards.public';
import { InvitationModule } from './modules/invitation/invitation.public';
import { NotificationModule } from './modules/notification/notification.public';
import { ProjectsModule } from './modules/projects/projects.public';
import { SearchModule } from './modules/search/search.public';
import { TenantModule } from './modules/tenant/tenant.public';
import { UserModule } from './modules/user/user.public';

/**
 * Modular monolith root. One Nest module per bounded context (apps/api/CLAUDE.md) — health,
 * the market pack, auth, the audit log, tenant, user, invitation, settings, the catalog, the CRM,
 * search, projects, proposals, the design studio, the customer link and the owner's dashboards
 * today; the rest land with their slices: survey, agent, admin.
 *
 * The deny-by-default guard is bound HERE, as APP_GUARD, because this is the one module that
 * imports both `@raylinea/server` (the guard) and the auth module (the `SessionResolver` it depends on);
 * declared in CommonModule it would fail at boot in that module's injector.
 */
@Module({
  imports: [
    LoggerModule.forRoot({ pinoHttp: pinoHttpOptions }),
    TsRestModule.register({ isGlobal: true, validateResponses: true }),
    CommonModule,
    TemporalModule,
    healthModule('raylinea-api'),
    MarketModule,
    AuthModule,
    AuditModule,
    BillingModule,
    PlanLimitsModule,
    BillingNoticeModule,
    InvoiceDocumentModule,
    TenantModule,
    UserModule,
    InvitationModule,
    SettingsRoutesModule,
    CompanySettingsModule,
    NotificationModule,
    FileModule,
    CatalogModule,
    CrmModule,
    SearchModule,
    ProjectsModule,
    ProposalsModule,
    StudioModule,
    SavedPartsModule,
    CustomerLinkModule,
    DashboardsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: SessionGuard },
    // Second, so the company is known: the billing gate reads the session the first one attached.
    { provide: APP_GUARD, useExisting: BillingStateGuard },
  ],
})
export class AppModule {}
