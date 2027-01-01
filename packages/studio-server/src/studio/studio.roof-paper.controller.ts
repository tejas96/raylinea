import { Controller, Inject, NotFoundException, Req } from '@nestjs/common';
import { roofPaperContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { responseOf } from '@raylinea/server/auth/cookies';
import { readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, sessionOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { StudioRoofPaperService } from './studio.roof-paper.service';

/**
 * The roof certificates of a design: read by any member who reaches the design, made by a person who may sign it. A
 * paper changes nothing of the design, so a plan that is not paid or a closed deal stops none.
 */
@Controller()
export class StudioRoofPaperController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(StudioRoofPaperService) private readonly papers: StudioRoofPaperService) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(roofPaperContract)
  @RouteBillingMap(roofPaperContract, { make: 'ungated' })
  @RouteAccessMap(roofPaperContract, {
    // The service asks for the right to sign once it knows that the design is in reach: one that is not is a 404.
    make: 'member',
    list: 'member',
    file: 'member',
    // The printer's own: a signed grant of some minutes is its whole authority.
    print: 'public',
  })
  handler(@Req() req: Request) {
    // The address of the logo opens for some minutes: no browser or web view keeps it.
    const unkept = () => responseOf(req).setHeader('Cache-Control', 'no-store');
    return tsRestHandler(roofPaperContract, {
      make: async ({ params, body }) => {
        unkept();
        const { displayName } = sessionOf(req).actor;
        return {
          status: 200 as const,
          body: await this.papers.make(readerOf(req), params.id, body, displayName, actOf(req)),
        };
      },
      list: async ({ params }) => {
        unkept();
        return {
          status: 200 as const,
          body: { papers: await this.papers.list(readerOf(req), params.id) },
        };
      },
      file: async ({ params }) => ({
        status: 200 as const,
        body: { download: await this.papers.file(readerOf(req), params.id, params.paperId) },
      }),
      print: async ({ params, query }) => {
        unkept();
        const paper = await this.papers.printable(params.paperId, query.grant, Date.now());
        if (paper === null) throw new NotFoundException('No such paper.');
        return { status: 200 as const, body: paper };
      },
    });
  }
}
