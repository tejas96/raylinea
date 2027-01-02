import { Controller, Inject } from '@nestjs/common';
import { taskContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { TaskFiles } from './task.files';
import { TaskLists } from './task.lists';
import { TaskService } from './task.service';

const USES = { page: 'tasks', right: 'task.use' } as const;

@Controller()
export class TaskController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(TaskService) private readonly tasks: TaskService,
    @Inject(TaskLists) private readonly lists: TaskLists,
    @Inject(TaskFiles) private readonly files: TaskFiles,
  ) {}

  @TsRestHandler(taskContract)
  @RouteAccessMap(taskContract, {
    list: USES,
    counts: USES,
    people: { page: 'tasks', right: 'task.seeTeam' },
    sees: USES,
    read: USES,
    create: USES,
    change: USES,
    move: USES,
    finish: USES,
    reopen: USES,
    remove: USES,
    giveBack: USES,
    comment: USES,
    files: USES,
    addFiles: USES,
    removeFile: USES,
  })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(taskContract, {
      list: async ({ query }) => ({ status: 200, body: await this.lists.list(actor, query) }),
      counts: async ({ query }) => ({ status: 200, body: await this.lists.counts(actor, query) }),
      people: async () => ({ status: 200, body: { items: await this.lists.people(actor) } }),
      sees: async ({ query: { subjectKind: kind, subjectId: id, memberId } }) => ({
        status: 200,
        body: { sees: await this.lists.sees(actor, { kind, id }, memberId) },
      }),
      read: async ({ params }) => ({ status: 200, body: await this.lists.read(actor, params.id) }),
      create: async ({ body, headers }) => ({
        status: 201,
        body: await this.tasks.create(actor, body, headers),
      }),
      change: async ({ params, body }) => ({
        status: 200,
        body: await this.tasks.change(actor, params.id, body),
      }),
      move: async ({ params, body }) => ({
        status: 200,
        body: await this.tasks.move(actor, params.id, body.dueOn),
      }),
      finish: async ({ params }) => ({
        status: 200,
        body: await this.tasks.setDone(actor, params.id, true),
      }),
      reopen: async ({ params }) => ({
        status: 200,
        body: await this.tasks.setDone(actor, params.id, false),
      }),
      remove: async ({ params }) => {
        await this.tasks.remove(actor, params.id);
        return { status: 204, body: undefined };
      },
      giveBack: async ({ params, body }) => {
        await this.tasks.giveBack(actor, params.id, body.reason);
        return { status: 204, body: undefined };
      },
      comment: async ({ params, body }) => {
        await this.tasks.comment(actor, params.id, body.text);
        return { status: 204, body: undefined };
      },
      files: async ({ params }) => ({
        status: 200,
        body: { items: await this.files.list(actor, params.id) },
      }),
      addFiles: async ({ params, body }) => ({
        status: 200,
        body: { items: await this.files.add(actor, params.id, body.fileIds) },
      }),
      removeFile: async ({ params }) => {
        await this.files.remove(actor, params.id, params.fileId);
        return { status: 204, body: undefined };
      },
    });
  }
}
