import { Controller, Inject, Req } from '@nestjs/common';
import { catalogImportContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, rightsOf, tenantIdOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { CatalogImportService } from './catalog.import.service';
import { CatalogImportPreviewService } from './catalog.import-preview.service';
import { CatalogImportRunService } from './catalog.import-run.service';
import { MANAGE_CATALOG } from './internal/write-checks';

const MANAGE = { capability: MANAGE_CATALOG } as const;

@Controller()
export class CatalogImportController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(CatalogImportService) private readonly imports: CatalogImportService,
    @Inject(CatalogImportPreviewService) private readonly previews: CatalogImportPreviewService,
    @Inject(CatalogImportRunService) private readonly runs: CatalogImportRunService,
  ) {}

  @TsRestHandler(catalogImportContract)
  // Every door is the manage grant's; Finance's limited cell passes it and the service refuses it,
  // since an import writes prices.
  @RouteBillingMap(catalogImportContract, {
    start: 'ungated',
    map: 'ungated',
    fix: 'ungated',
    run: 'ungated',
  })
  @RouteAccessMap(catalogImportContract, {
    start: MANAGE,
    imports: MANAGE,
    import: MANAGE,
    map: MANAGE,
    rows: MANAGE,
    fix: MANAGE,
    run: MANAGE,
  })
  handler(@Req() req: Request) {
    const tenantId = () => tenantIdOf(req);
    const rights = () => rightsOf(req);
    return tsRestHandler(catalogImportContract, {
      start: async ({ body, headers }) => ({
        status: 201,
        body: await this.imports.start(tenantId(), rights(), body, headers, actOf(req)),
      }),
      imports: async ({ query }) => ({
        status: 200,
        body: await this.imports.imports(tenantId(), rights(), query),
      }),
      import: async ({ params }) => ({
        status: 200,
        body: await this.imports.import(tenantId(), rights(), params.id),
      }),
      map: async ({ params, body }) => ({
        status: 200,
        body: await this.imports.map(tenantId(), rights(), params.id, body, actOf(req).now),
      }),
      rows: async ({ params, query }) => ({
        status: 200,
        body: await this.previews.page(tenantId(), rights(), params.id, query, actOf(req).now),
      }),
      fix: async ({ params, body }) => ({
        status: 200,
        body: await this.previews.fix(
          tenantId(),
          rights(),
          params.id,
          params.rowNumber,
          body,
          actOf(req).now,
        ),
      }),
      run: async ({ params }) => ({
        status: 200,
        body: await this.runs.run(tenantId(), rights(), params.id, actOf(req)),
      }),
    });
  }
}
