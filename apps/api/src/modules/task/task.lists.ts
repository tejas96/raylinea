import { Inject, Injectable } from '@nestjs/common';
import type { ListQuery, Paginated, Task, TaskCounts } from '@raylinea/contracts';
import type { TaskSection } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb } from '../../common/db/company-db';
import { memberFaces } from '../../common/db/versions';
import { countByPerson } from './task.home.repository';
import { countTasks, listTasks, lockTask, type TaskScope } from './task.repository';
import { TaskWriter, todayOf } from './task.writer';

/** What a person reads of to-dos: one, a list, and how many. */
@Injectable()
export class TaskLists {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(TaskWriter) private readonly writer: TaskWriter,
  ) {}

  list(
    actor: Actor,
    query: ListQuery & TaskScope & { readonly section?: TaskSection },
  ): Promise<Paginated<Task>> {
    return this.db.read(actor.companyId, async (tx) => {
      const { rows, totalCount } = await listTasks(tx, actor, query, todayOf(actor));
      return { items: await this.writer.all(tx, actor, rows), totalCount };
    });
  }

  counts(actor: Actor, scope: TaskScope): Promise<TaskCounts> {
    return this.db.read(actor.companyId, (tx) => countTasks(tx, actor, scope, todayOf(actor)));
  }

  /** Who of the team has something up to today. */
  people(actor: Actor) {
    return this.db.read(actor.companyId, async (tx) => {
      const counts = await countByPerson(tx, actor, todayOf(actor));
      const faces = await memberFaces(
        tx,
        actor.companyId,
        counts.map(({ memberId }) => memberId),
      );
      return counts.flatMap(({ memberId, ...count }) => {
        const member = faces.get(memberId);
        return member === undefined ? [] : [{ member, ...count }];
      });
    });
  }

  read(actor: Actor, id: string): Promise<Task> {
    return this.db.read(actor.companyId, async (tx) =>
      this.writer.one(tx, actor, await lockTask(tx, actor, id)),
    );
  }
}
