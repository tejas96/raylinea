import { Controller, Inject } from '@nestjs/common';
import { numberContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { NumberService } from './number.service';

@Controller()
export class NumberController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(NumberService) private readonly numbers: NumberService) {}

  @TsRestHandler(numberContract)
  @RouteAccessMap(numberContract, {
    list: 'company.numbers',
    change: 'company.numbers',
  })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(numberContract, {
      list: async () => ({ status: 200, body: { items: await this.numbers.list(actor) } }),
      change: async ({ params, body }) => ({
        status: 200,
        body: await this.numbers.change(actor, params.kind, body),
      }),
    });
  }
}
