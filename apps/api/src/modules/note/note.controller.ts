import { Controller, Inject } from '@nestjs/common';
import { noteContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { NoteService } from './note.service';

@Controller()
export class NoteController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(NoteService) private readonly notes: NoteService) {}

  /** `member`: whether somebody sees the record is asked of the record itself. */
  @TsRestHandler(noteContract)
  @RouteAccessMap(noteContract, {
    create: 'member',
    change: 'member',
    remove: 'member',
    people: 'member',
  })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(noteContract, {
      create: async ({ body, headers }) => ({
        status: 201,
        body: await this.notes.create(actor, body, headers),
      }),
      change: async ({ params, body }) => ({
        status: 200,
        body: await this.notes.change(actor, params.id, body),
      }),
      remove: async ({ params }) => {
        await this.notes.remove(actor, params.id);
        return { status: 204, body: undefined };
      },
      people: async ({ query }) => ({
        status: 200,
        body: {
          items: await this.notes.people(
            actor,
            { kind: query.subjectKind, id: query.subjectId },
            query.search,
          ),
        },
      }),
    });
  }
}
