import { Controller, Inject, NotFoundException, Req } from '@nestjs/common';
import { drawingsPaperContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { responseOf } from '../../common/auth/cookies';
import { RouteBillingMap } from '../../common/auth/route-billing';
import { actOf, sessionOf } from '../../common/auth/session-context';
import { readerOf } from '../crm/crm.public';
import { StudioDrawingsPaperService } from './studio.drawings-paper.service';

/**
 * A design's drawings on paper, for any member who reaches the design: they say what the Drawings window shows. A
 * paper changes nothing of the design, so a plan that is not paid or a closed lead stops none.
 */
@Controller()
export class StudioDrawingsPaperController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioDrawingsPaperService) private readonly papers: StudioDrawingsPaperService,
  ) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(drawingsPaperContract)
  @RouteBillingMap(drawingsPaperContract, { make: 'ungated' })
  @RouteAccessMap(drawingsPaperContract, {
    make: 'member',
    signedSheets: 'member',
    pdf: 'member',
    dxf: 'member',
    sheetPng: 'member',
    // The printer's own: a signed grant of some minutes is its whole authority.
    print: 'public',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(drawingsPaperContract, {
      make: async ({ params, body }) => {
        // Its logo's address opens for some minutes: no browser or web view keeps it.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        const { displayName } = sessionOf(req).actor;
        return {
          status: 200 as const,
          body: await this.papers.make(readerOf(req), params.id, body, displayName, actOf(req)),
        };
      },
      signedSheets: async ({ params: { id, signId } }) => {
        // As the drawing of a version: nothing of a design is kept on the device.
        responseOf(req).setHeader('Cache-Control', 'no-store');
        const body = await this.papers.signedSheets(readerOf(req), id, signId);
        return { status: 200 as const, body };
      },
      pdf: async ({ params }) => ({
        status: 200 as const,
        body: { download: await this.papers.pdf(readerOf(req), params.id, params.paperId) },
      }),
      dxf: async ({ params }) => ({
        status: 200 as const,
        body: { download: await this.papers.dxf(readerOf(req), params.id, params.paperId) },
      }),
      sheetPng: async ({ params: { id, paperId, sheet } }) => ({
        status: 200 as const,
        body: { download: await this.papers.sheetPng(readerOf(req), id, paperId, sheet) },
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
