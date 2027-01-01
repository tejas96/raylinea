import { Controller, Inject } from '@nestjs/common';
import { searchContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { SearchService } from './search.service';

@Controller()
export class SearchController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(SearchService) private readonly search: SearchService) {}

  @TsRestHandler(searchContract)
  @RouteAccessMap(searchContract, { find: 'member' })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(searchContract, {
      find: async ({ query }) => ({
        status: 200,
        body: { items: await this.search.find(actor, query.text) },
      }),
    });
  }
}
