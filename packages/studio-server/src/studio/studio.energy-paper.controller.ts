import { Controller, Inject, NotFoundException, Req } from '@nestjs/common';
import { energyPaperContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { responseOf } from '@raylinea/server/auth/cookies';
import { readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, sessionOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { StudioEnergyPaperService } from './studio.energy-paper.service';

/**
 * A design's year on paper, for any member who reaches the design: it says what the energy window says. A paper
 * changes nothing of the design, so a plan that is not paid or a closed deal stops none.
 */
@Controller()
export class StudioEnergyPaperController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioEnergyPaperService) private readonly papers: StudioEnergyPaperService,
  ) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(energyPaperContract)
  @RouteBillingMap(energyPaperContract, { make: 'ungated' })
  @RouteAccessMap(energyPaperContract, {
    make: 'member',
    pdf: 'member',
    // The printer's own: a signed grant of some minutes is its whole authority.
    print: 'public',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(energyPaperContract, {
      make: async ({ params, body }) => {
        // Its addresses open the customer's house: no browser or web view keeps them.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        const { displayName } = sessionOf(req).actor;
        return {
          status: 200 as const,
          body: await this.papers.make(readerOf(req), params.id, body, displayName, actOf(req)),
        };
      },
      pdf: async ({ params }) => ({
        status: 200 as const,
        body: { download: await this.papers.pdf(readerOf(req), params.id, params.paperId) },
      }),
      print: async ({ params, query }) => {
        responseOf(req).setHeader('Cache-Control', 'no-store');
        const paper = await this.papers.printable(params.paperId, query.grant, Date.now());
        if (paper === null) throw new NotFoundException('No such paper.');
        return { status: 200 as const, body: paper };
      },
    });
  }
}
