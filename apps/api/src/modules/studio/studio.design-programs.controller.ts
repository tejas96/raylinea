import { Controller, Inject, Req } from '@nestjs/common';
import { designProgramsContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { RouteBillingMap } from '../../common/auth/route-billing';
import { readerOf } from '../crm/crm.public';
import { StudioDesignProgramsService } from './studio.design-programs.service';

/**
 * A design's files for other programs, for any member who reaches the design: they have what its drawings show, and no
 * rate. They change nothing of it, so a plan that is not paid stops none.
 */
@Controller()
export class StudioDesignProgramsController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioDesignProgramsService) private readonly programs: StudioDesignProgramsService,
  ) {}

  // Topmost, so it is applied last: it serves each route from what the maps below declared.
  @TsRestHandler(designProgramsContract)
  @RouteBillingMap(designProgramsContract, {})
  @RouteAccessMap(designProgramsContract, { file: 'member' })
  handler(@Req() req: Request) {
    return tsRestHandler(designProgramsContract, {
      file: async ({ params: { id, paperId, program } }) => ({
        status: 200 as const,
        body: { download: await this.programs.file(readerOf(req), id, paperId, program) },
      }),
    });
  }
}
