import { Controller, Inject, Req } from '@nestjs/common';
import { companySettingsContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, tenantIdOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { CollectionsSettingsService } from './company-settings.collections.service';
import { QuietHoursService } from './company-settings.quiet-hours.service';

const MANAGE = { capability: 'onboarding.manage_tenant_settings' } as const;

@Controller()
export class CompanySettingsController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(QuietHoursService) private readonly quiet: QuietHoursService,
    @Inject(CollectionsSettingsService) private readonly collections: CollectionsSettingsService,
  ) {}

  @TsRestHandler(companySettingsContract)
  @RouteBillingMap(companySettingsContract, {
    saveQuietHours: 'ungated',
    saveCollections: 'ungated',
  })
  // The owner's, reads too (`F2.M01`).
  @RouteAccessMap(companySettingsContract, {
    quietHours: MANAGE,
    saveQuietHours: MANAGE,
    collections: MANAGE,
    saveCollections: MANAGE,
  })
  handler(@Req() req: Request) {
    return tsRestHandler(companySettingsContract, {
      quietHours: async () => ({ status: 200, body: await this.quiet.read(tenantIdOf(req)) }),
      saveQuietHours: async ({ body }) => ({
        status: 200,
        body: await this.quiet.save(tenantIdOf(req), body),
      }),
      collections: async () => ({
        status: 200,
        body: await this.collections.read(tenantIdOf(req)),
      }),
      saveCollections: async ({ body }) => ({
        status: 200,
        body: await this.collections.save(tenantIdOf(req), body, actOf(req)),
      }),
    });
  }
}
