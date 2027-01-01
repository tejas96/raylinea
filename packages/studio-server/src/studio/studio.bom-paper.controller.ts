import { Controller, Inject, NotFoundException, Req } from '@nestjs/common';
import { bomPaperContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { responseOf } from '@raylinea/server/auth/cookies';
import { readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, sessionOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { StudioBomPaperService } from './studio.bom-paper.service';
import { StudioBomPaperFilesService } from './studio.bom-paper-files.service';

/**
 * The BOM on paper, for any member who reaches the design: what a paper says is what the list says, and one
 * with rates is held to the catalog's right by the service, which reads that from the paper itself. A paper
 * changes nothing of the design, so a plan that is not paid or a closed deal stops none.
 */
@Controller()
export class StudioBomPaperController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioBomPaperService) private readonly papers: StudioBomPaperService,
    @Inject(StudioBomPaperFilesService) private readonly files: StudioBomPaperFilesService,
  ) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(bomPaperContract)
  @RouteBillingMap(bomPaperContract, { make: 'ungated' })
  @RouteAccessMap(bomPaperContract, {
    make: 'member',
    pdf: 'member',
    excel: 'member',
    // The printer's own: a signed grant of some minutes is its whole authority.
    print: 'public',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(bomPaperContract, {
      make: async ({ params, body }) => {
        // What things cost is in the answer: no browser or web view keeps it.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        const { displayName } = sessionOf(req).actor;
        const paper = await this.papers.make(
          readerOf(req),
          params.id,
          body,
          displayName,
          actOf(req),
        );
        return { status: 201 as const, body: paper };
      },
      pdf: async ({ params }) => ({
        status: 200 as const,
        body: { download: await this.files.pdf(readerOf(req), params.id, params.paperId) },
      }),
      excel: async ({ params }) => ({
        status: 200 as const,
        body: { download: await this.files.excel(readerOf(req), params.id, params.paperId) },
      }),
      print: async ({ params, query }) => {
        responseOf(req).setHeader('Cache-Control', 'no-store');
        const paper = await this.files.printable(params.paperId, query.grant, Date.now());
        if (paper === null) throw new NotFoundException('No such paper.');
        return { status: 200 as const, body: paper };
      },
    });
  }
}
