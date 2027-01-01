import { Controller, Inject, Req } from '@nestjs/common';
import { IF_MATCH_HEADER, steelFramesContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, rightsOf, tenantIdOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { StudioSteelFramesService } from './studio.steel-frames.service';

const DESIGN = { capability: 'studio.create_edit_designs' } as const;

/**
 * The company's own steel frames. Reading and keeping them is the design grant's, as
 * drawing the steel is; the service asks for the approval grant where a signature is concerned. In
 * the billing matrix every write is the design's own save, which pauses with the plan.
 */
@Controller()
export class StudioSteelFramesController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioSteelFramesService) private readonly frames: StudioSteelFramesService,
  ) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(steelFramesContract)
  @RouteBillingMap(steelFramesContract, {
    add: 'studio_design_edit',
    save: 'studio_design_edit',
    archive: 'studio_design_edit',
  })
  @RouteAccessMap(steelFramesContract, {
    list: DESIGN,
    add: DESIGN,
    save: DESIGN,
    archive: DESIGN,
  })
  handler(@Req() req: Request) {
    const tenantId = tenantIdOf(req);
    const act = actOf(req);
    return tsRestHandler(steelFramesContract, {
      list: async ({ query }) => ({
        status: 200 as const,
        body: await this.frames.list(tenantId, query),
      }),
      add: async ({ body, headers }) => ({
        status: 201 as const,
        body: await this.frames.add(tenantId, rightsOf(req), body, headers, act),
      }),
      save: async ({ params, body, headers }) => ({
        status: 200 as const,
        body: await this.frames.save(
          tenantId,
          rightsOf(req),
          params.id,
          Number(headers[IF_MATCH_HEADER]),
          body,
          act,
        ),
      }),
      archive: async ({ params }) => {
        await this.frames.archive(tenantId, rightsOf(req), params.id, act);
        return { status: 204 as const, body: undefined };
      },
    });
  }
}
