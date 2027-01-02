import { Controller, Inject } from '@nestjs/common';
import { homeContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { HomeService } from './home.service';

@Controller()
export class HomeController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(HomeService) private readonly home: HomeService) {}

  @TsRestHandler(homeContract)
  @RouteAccessMap(homeContract, { read: 'member', waiting: 'member' })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(homeContract, {
      read: async ({ query }) => ({ status: 200, body: await this.home.read(actor, query.limit) }),
      waiting: async () => ({ status: 200, body: { items: await this.home.waiting(actor) } }),
    });
  }
}
