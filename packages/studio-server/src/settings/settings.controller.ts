import { Controller, Inject, Req } from '@nestjs/common';
import { documentSettingsContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, tenantIdOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { readerOf } from './internal/reader';
import { SettingsBrandingService } from './settings.branding.service';
import { SettingsService } from './settings.service';
import { SettingsTemplatesService } from './settings.templates.service';

const MANAGE = { capability: 'onboarding.manage_tenant_settings' } as const;

@Controller()
export class SettingsController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(SettingsTemplatesService) private readonly templates: SettingsTemplatesService,
    @Inject(SettingsBrandingService) private readonly branding: SettingsBrandingService,
  ) {}

  @TsRestHandler(documentSettingsContract)
  // Every write, and the settings screens' own reads, are the owner's.
  @RouteBillingMap(documentSettingsContract, {
    saveBusinessProfile: 'ungated',
    saveTaxRegistrations: 'ungated',
    saveBranding: 'ungated',
    saveProposalTemplate: 'ungated',
    saveTimelineTemplate: 'ungated',
    createTrancheTemplate: 'ungated',
    saveTrancheTemplate: 'ungated',
    archiveTrancheTemplate: 'ungated',
    restoreTrancheTemplate: 'ungated',
    makeDefaultTrancheTemplate: 'ungated',
    previewTrancheSchedule: 'ungated',
  })
  @RouteAccessMap(documentSettingsContract, {
    businessProfile: MANAGE,
    saveBusinessProfile: MANAGE,
    taxRegistrations: MANAGE,
    saveTaxRegistrations: MANAGE,
    branding: MANAGE,
    saveBranding: MANAGE,
    proposalTemplate: MANAGE,
    saveProposalTemplate: MANAGE,
    timelineTemplate: MANAGE,
    saveTimelineTemplate: MANAGE,
    trancheTemplates: MANAGE,
    createTrancheTemplate: MANAGE,
    saveTrancheTemplate: MANAGE,
    archiveTrancheTemplate: MANAGE,
    restoreTrancheTemplate: MANAGE,
    makeDefaultTrancheTemplate: MANAGE,
    previewTrancheSchedule: MANAGE,
  })
  handler(@Req() req: Request) {
    const tenantId = () => tenantIdOf(req);
    return tsRestHandler(documentSettingsContract, {
      businessProfile: async () => ({
        status: 200,
        body: await this.settings.businessProfile(tenantId()),
      }),
      saveBusinessProfile: async ({ body }) => ({
        status: 200,
        body: await this.settings.saveBusinessProfile(tenantId(), body, actOf(req)),
      }),
      taxRegistrations: async () => ({
        status: 200,
        body: await this.settings.taxRegistrations(tenantId()),
      }),
      saveTaxRegistrations: async ({ body }) => ({
        status: 200,
        body: await this.settings.saveTaxRegistrations(tenantId(), body, actOf(req), readerOf(req)),
      }),
      branding: async () => ({ status: 200, body: await this.branding.read(tenantId()) }),
      saveBranding: async ({ body }) => ({
        status: 200,
        body: await this.branding.save(tenantId(), body, actOf(req)),
      }),
      proposalTemplate: async ({ query }) => ({
        status: 200,
        body: await this.templates.proposalTemplate(tenantId(), query.reader ?? readerOf(req)),
      }),
      saveProposalTemplate: async ({ body }) => ({
        status: 200,
        body: await this.templates.saveProposalTemplate(
          tenantId(),
          body,
          actOf(req),
          readerOf(req),
        ),
      }),
      timelineTemplate: async ({ query }) => ({
        status: 200,
        body: await this.templates.timelineTemplate(tenantId(), query.reader ?? readerOf(req)),
      }),
      saveTimelineTemplate: async ({ body }) => ({
        status: 200,
        body: await this.templates.saveTimelineTemplate(
          tenantId(),
          body,
          actOf(req),
          readerOf(req),
        ),
      }),
      trancheTemplates: async () => ({
        status: 200,
        body: await this.templates.trancheTemplates(tenantId()),
      }),
      createTrancheTemplate: async ({ body, headers }) => ({
        status: 201,
        body: await this.templates.createTrancheTemplate(tenantId(), body, headers, actOf(req)),
      }),
      saveTrancheTemplate: async ({ params, body }) => ({
        status: 200,
        body: await this.templates.saveTrancheTemplate(tenantId(), params.id, body, actOf(req)),
      }),
      archiveTrancheTemplate: async ({ params }) => ({
        status: 200,
        body: await this.templates.archiveTrancheTemplate(tenantId(), params.id, actOf(req)),
      }),
      restoreTrancheTemplate: async ({ params }) => ({
        status: 200,
        body: await this.templates.restoreTrancheTemplate(tenantId(), params.id, actOf(req)),
      }),
      previewTrancheSchedule: async ({ body }) => ({
        status: 200,
        body: await this.templates.previewTrancheSchedule(tenantId(), body),
      }),
      makeDefaultTrancheTemplate: async ({ params }) => ({
        status: 200,
        body: await this.templates.makeDefaultTrancheTemplate(tenantId(), params.id, actOf(req)),
      }),
    });
  }
}
