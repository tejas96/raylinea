import { Controller, Inject } from '@nestjs/common';
import { placeContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { PlaceService } from './place.service';

@Controller()
export class PlaceController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(PlaceService) private readonly places: PlaceService) {}

  @TsRestHandler(placeContract)
  @RouteAccessMap(placeContract, { search: 'member', at: 'member' })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(placeContract, {
      search: async ({ query: { search, latitude, longitude } }) => ({
        status: 200,
        body: await this.places.search(
          actor,
          search,
          latitude === undefined || longitude === undefined ? null : { latitude, longitude },
        ),
      }),
      at: async ({ query }) => ({ status: 200, body: await this.places.at(actor, query) }),
    });
  }
}
