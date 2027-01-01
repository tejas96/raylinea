import { Controller, Inject, Req } from '@nestjs/common';
import { catalogContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, rightsOf, tenantIdOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { CatalogService } from './catalog.service';

const MANAGE = { capability: 'onboarding.manage_catalog' } as const;

@Controller()
export class CatalogController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(CatalogService) private readonly catalog: CatalogService) {}

  @TsRestHandler(catalogContract)
  // Every member picks from the catalog, and the money in it is shown by grant (ruling 1A).
  // Adding an own SKU is `add_own_catalog_items` OR the outright manage grant, so its door is
  // `member` and the service decides; every other write, and the price history, is the manage
  // grant's — Finance's limited cell passes this door and the service refuses its writes.
  @RouteBillingMap(catalogContract, {
    createItem: 'ungated',
    saveItem: 'ungated',
    archiveItem: 'ungated',
    unarchiveItem: 'ungated',
    saveOverride: 'ungated',
    clearOverride: 'ungated',
    recordRate: 'ungated',
  })
  @RouteAccessMap(catalogContract, {
    items: 'member',
    item: 'member',
    createItem: 'member',
    saveItem: MANAGE,
    archiveItem: MANAGE,
    unarchiveItem: MANAGE,
    saveOverride: MANAGE,
    clearOverride: MANAGE,
    recordRate: MANAGE,
    rateEntries: MANAGE,
  })
  handler(@Req() req: Request) {
    const tenantId = () => tenantIdOf(req);
    const rights = () => rightsOf(req);
    return tsRestHandler(catalogContract, {
      items: async ({ query }) => ({
        status: 200,
        body: await this.catalog.list(tenantId(), rights(), query, Date.now()),
      }),
      item: async ({ params }) => ({
        status: 200,
        body: await this.catalog.item(tenantId(), rights(), params.id, Date.now()),
      }),
      createItem: async ({ body, headers }) => ({
        status: 201,
        body: await this.catalog.createItem(tenantId(), rights(), body, headers, actOf(req)),
      }),
      saveItem: async ({ params, body }) => ({
        status: 200,
        body: await this.catalog.saveItem(tenantId(), rights(), params.id, body, actOf(req)),
      }),
      archiveItem: async ({ params }) => ({
        status: 200,
        body: await this.catalog.setArchived(tenantId(), rights(), params.id, true, actOf(req)),
      }),
      unarchiveItem: async ({ params }) => ({
        status: 200,
        body: await this.catalog.setArchived(tenantId(), rights(), params.id, false, actOf(req)),
      }),
      saveOverride: async ({ params, body, headers }) => ({
        status: 200,
        body: await this.catalog.saveOverride(
          tenantId(),
          rights(),
          params.id,
          body,
          headers,
          actOf(req),
        ),
      }),
      clearOverride: async ({ params }) => ({
        status: 200,
        body: await this.catalog.clearOverride(tenantId(), rights(), params.id, actOf(req)),
      }),
      recordRate: async ({ params, body, headers }) => ({
        status: 201,
        body: await this.catalog.recordRate(
          tenantId(),
          rights(),
          params.id,
          body,
          headers,
          actOf(req),
        ),
      }),
      rateEntries: async ({ params, query }) => ({
        status: 200,
        body: await this.catalog.rateEntries(tenantId(), params.id, query, Date.now()),
      }),
    });
  }
}
