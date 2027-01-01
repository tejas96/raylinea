import { Controller, Inject, NotFoundException, Req } from '@nestjs/common';
import { basisPaperContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { responseOf } from '@raylinea/server/auth/cookies';
import { readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, sessionOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { StudioBasisPaperService } from './studio.basis-paper.service';

/**
 * A design's basis report, for any member who reaches the design: it says what the steps of the design say. A paper
 * changes nothing of the design, so a plan that is not paid or a closed deal stops none.
 */
@Controller()
export class StudioBasisPaperController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(StudioBasisPaperService) private readonly papers: StudioBasisPaperService) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(basisPaperContract)
  @RouteBillingMap(basisPaperContract, { make: 'ungated' })
  @RouteAccessMap(basisPaperContract, {
    make: 'member',
    pdf: 'member',
    // The printer's own: a signed grant of some minutes is its whole authority.
    print: 'public',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(basisPaperContract, {
      make: async ({ params, body }) => {
        // Its address opens the company's logo: no browser or web view keeps it.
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
