import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TsRestModule } from '@ts-rest/nest';
import { LoggerModule } from 'nestjs-pino';
import { SessionGuard } from './common/auth/session.guard';
import { CommonModule } from './common/common.module';
import { pinoHttpOptions } from './common/logging';
import { TemporalModule } from './common/temporal/temporal.module';
import { AuditModule } from './modules/audit/audit.public';
import { AuthModule } from './modules/auth/auth.public';
import { BillingModule, BillingStateGuard } from './modules/billing/billing.public';
import { BillingNoticeModule } from './modules/billing/billing-notice.public';
import { InvoiceDocumentModule } from './modules/billing/invoice-document.public';
import { CatalogModule } from './modules/catalog/catalog.public';
import { CrmModule } from './modules/crm/crm.public';
import { CustomerLinkModule } from './modules/customer-link/customer-link.public';
import { DashboardsModule } from './modules/dashboards/dashboards.public';
import { FileModule } from './modules/file/file.public';
import { HealthModule } from './modules/health/health.public';
import { InvitationModule } from './modules/invitation/invitation.public';
import { MarketModule } from './modules/market/market.public';
import { NotificationModule } from './modules/notification/notification.public';
import { ProjectsModule } from './modules/projects/projects.public';
import { ProposalsModule } from './modules/proposals/proposals.public';
import { SavedPartsModule } from './modules/saved-parts/saved-parts.public';
import { SearchModule } from './modules/search/search.public';
import { SettingsModule } from './modules/settings/settings.public';
import { TenantModule } from './modules/tenant/tenant.public';
import { UserModule } from './modules/user/user.public';

/**
 * Modular monolith root. One Nest module per bounded context (apps/api/CLAUDE.md) — health,
 * the market pack, auth, the audit log, tenant, user, invitation, settings, the catalog, the CRM,
 * search, projects, proposals, the customer link and the owner's dashboards
 * today; the rest land with their slices: survey, agent, admin.
 *
 * The deny-by-default guard is bound HERE, as APP_GUARD, because this is the one module that
 * imports both `common/` (the guard) and the auth module (the `SessionResolver` it depends on);
 * declared in CommonModule it would fail at boot in that module's injector.
 */
@Module({
  imports: [
    LoggerModule.forRoot({ pinoHttp: pinoHttpOptions }),
    TsRestModule.register({ isGlobal: true, validateResponses: true }),
    CommonModule,
    TemporalModule,
    HealthModule,
    MarketModule,
    AuthModule,
    AuditModule,
    BillingModule,
    BillingNoticeModule,
    InvoiceDocumentModule,
    TenantModule,
    UserModule,
    InvitationModule,
    SettingsModule,
    NotificationModule,
    FileModule,
    CatalogModule,
    CrmModule,
    SearchModule,
    ProjectsModule,
    ProposalsModule,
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
