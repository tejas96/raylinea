import { Controller, Inject, Req } from '@nestjs/common';
import { eventContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { responseOf } from '../../common/auth/cookies';
import { EventService } from './event.service';

@Controller()
export class EventController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(EventService) private readonly events: EventService) {}

  @TsRestHandler(eventContract)
  @RouteAccessMap(eventContract, {
    // Whoever may see a record sees what happened to it; the service asks the record's own module.
    timeline: 'member',
    log: 'log.see',
    exportLog: 'log.see',
  })
  handler(@CurrentActor() actor: Actor, @Req() req: Request) {
    return tsRestHandler(eventContract, {
      timeline: async ({ query: { subjectKind, subjectId, ...page } }) => ({
        status: 200,
        body: await this.events.timeline(actor, { kind: subjectKind, id: subjectId }, page),
      }),
      log: async ({ query }) => ({ status: 200, body: await this.events.log(actor, query) }),
      exportLog: async ({ query }) => {
        const { name, csv } = await this.events.exportLog(actor, query);
        responseOf(req).attachment(name);
        return { status: 200, body: csv };
      },
    });
  }
}
