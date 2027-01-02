import { Controller, Inject } from '@nestjs/common';
import { factContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { FactService } from './fact.service';

@Controller()
export class FactController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(FactService) private readonly facts: FactService) {}

  @TsRestHandler(factContract)
  @RouteAccessMap(factContract, { read: 'member' })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(factContract, {
      read: async ({ params }) => ({
        status: 200,
        body: {
          facts: await this.facts.read(actor, { kind: params.subjectKind, id: params.subjectId }),
        },
      }),
    });
  }
}
