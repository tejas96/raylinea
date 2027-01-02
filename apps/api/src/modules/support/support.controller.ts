import { Controller, Inject } from '@nestjs/common';
import { supportContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { SupportService } from './support.service';

@Controller()
export class SupportController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(SupportService) private readonly support: SupportService) {}

  @TsRestHandler(supportContract)
  @RouteAccessMap(supportContract, { list: 'member', write: 'member' })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(supportContract, {
      list: async () => ({ status: 200, body: { items: await this.support.list(actor) } }),
      write: async ({ body }) => ({ status: 200, body: await this.support.write(actor, body) }),
    });
  }
}
