import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { ListQuery, Paginated, Task, TaskCounts } from '@raylinea/contracts';
import type { TaskSection } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb } from '../../common/db/company-db';
import { memberFaces } from '../../common/db/versions';
import { type SubjectRef, Subjects } from '../../common/subjects/subjects';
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
    @Inject(Subjects) private readonly subjects: Subjects,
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

  /** A kind that does not say who sees it is open to everybody who has its page. */
  sees(actor: Actor, subject: SubjectRef, memberId: string): Promise<boolean> {
    return this.db.read(actor.companyId, async (tx) => {
      if ((await this.subjects.one(tx, actor, subject)) === null) {
        throw new NotFoundException('There is no such record.');
      }
      const people = await this.subjects
        .named(subject.kind)
        ?.seenBy?.(tx, actor.companyId, subject.id, { withOutside: true });
      return people === undefined || people.includes(memberId);
    });
  }

  read(actor: Actor, id: string): Promise<Task> {
    return this.db.read(actor.companyId, async (tx) =>
      this.writer.one(tx, actor, await lockTask(tx, actor, id)),
    );
  }
}
