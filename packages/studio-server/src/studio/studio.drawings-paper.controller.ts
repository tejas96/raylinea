import { Controller, Inject, NotFoundException, Req } from '@nestjs/common';
import { drawingsPaperContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { responseOf } from '@raylinea/server/auth/cookies';
import { readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf, sessionOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { StudioDesignViewsService } from './studio.design-views.service';
import { StudioDrawingsPaperService } from './studio.drawings-paper.service';

/**
 * A design's drawings on paper, for any member who reaches the design: they say what the Drawings window shows. A
 * paper changes nothing of the design, so a plan that is not paid or a closed deal stops none; the pictures of the 3D
 * that it shows are files of the design, kept by who may change it.
 */
@Controller()
export class StudioDrawingsPaperController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioDrawingsPaperService) private readonly papers: StudioDrawingsPaperService,
    @Inject(StudioDesignViewsService) private readonly views: StudioDesignViewsService,
  ) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(drawingsPaperContract)
  @RouteBillingMap(drawingsPaperContract, { make: 'ungated', keepViews: 'create_edit_records' })
  @RouteAccessMap(drawingsPaperContract, {
    make: 'member',
    keepViews: { capability: 'studio.create_edit_designs' },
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
        const act = actOf(req);
        const made = await this.papers.make(readerOf(req), params.id, body, displayName, act);
        return made.answer === 'made'
          ? { status: 200 as const, body: made.paper }
          : { status: 202 as const, body: { versionId: made.versionId } };
      },
      keepViews: async ({ params, body }) => {
        const on = { designId: params.id, versionId: params.versionId };
        return {
          status: 200 as const,
          body: await this.views.keep(readerOf(req), on, body, actOf(req)),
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
