import { Controller, Inject, Req } from '@nestjs/common';
import { paperSetContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, sessionOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { StudioPaperSetService } from './studio.paper-set.service';

/**
 * Papers of a design as one PDF, for any member who reaches the design. One with rates is held to the catalog's right
 * by the service. A set changes nothing of the design, so a plan that is not paid or a closed deal stops none.
 */
@Controller()
export class StudioPaperSetController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(StudioPaperSetService) private readonly sets: StudioPaperSetService) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(paperSetContract)
  @RouteBillingMap(paperSetContract, { make: 'ungated' })
  @RouteAccessMap(paperSetContract, { make: 'member', pdf: 'member' })
  handler(@Req() req: Request) {
    return tsRestHandler(paperSetContract, {
      make: async ({ params, body }) => {
        const { displayName } = sessionOf(req).actor;
        const { id } = await this.sets.make(
          ...([readerOf(req), params.id, body, displayName, actOf(req)] as const),
        );
        return { status: 200 as const, body: { id } };
      },
      pdf: async ({ params }) => ({
        status: 200 as const,
        body: { download: await this.sets.pdf(readerOf(req), params.id, params.paperId) },
      }),
    });
  }
}
