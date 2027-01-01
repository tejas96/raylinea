import { Controller, Inject, Req } from '@nestjs/common';
import { studioDealsContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { readerOf } from '@raylinea/server/auth/reader';
import { actOf, studioSessionOf } from '@raylinea/server/auth/session-context';
import { StudioService } from '@raylinea/studio-server/studio';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { DealsListRepository } from './deals.list.repository';

@Controller()
export class DealsController {
  constructor(
    @Inject(DealsListRepository) private readonly deals: DealsListRepository,
    @Inject(StudioService) private readonly designs: StudioService,
  ) {}

  @TsRestHandler(studioDealsContract)
  @RouteAccessMap(studioDealsContract, {
    list: { capability: 'studio.create_edit_designs' },
    design: 'member',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(studioDealsContract, {
      list: async ({ query }) => ({
        status: 200,
        body: await this.deals.list(readerOf(req), query),
      }),
      // Who sees the deal opens its design; an editor of a company that is not paused makes the first.
      design: async ({ params }) => {
        const { access, paused } = studioSessionOf(req).membership;
        const mayMake = access === 'editor' && !paused;
        const body = await this.designs.open(readerOf(req), params.id, mayMake, actOf(req));
        return { status: 200, body };
      },
    });
  }
}
