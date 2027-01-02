import { Inject, Injectable } from '@nestjs/common';
import type { Task } from '@raylinea/contracts';
import { dayAt, mayChangeTask, mayDeleteTask, mayReturnTask, taskSection } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { memberFaces } from '../../common/db/versions';
import { countOfSubjects } from '../../common/events/event.repository';
import { type SubjectRef, Subjects } from '../../common/subjects/subjects';
import type { TaskRow } from './task.repository';

export const todayOf = ({ timeZone }: Actor) => dayAt({ timeZone }, Date.now());

export const subjectOf = (row: TaskRow): SubjectRef | null =>
  row.subjectKind === null || row.subjectId === null
    ? null
    : { kind: row.subjectKind, id: row.subjectId };

/** To-dos as the API answers them: people by name, a record by its label if the reader may open it. */
@Injectable()
export class TaskWriter {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(Subjects) private readonly subjects: Subjects) {}

  async one(tx: CompanyTx, actor: Actor, row: TaskRow): Promise<Task> {
    const [written] = await this.all(tx, actor, [row]);
    if (written === undefined) throw new Error('a to-do was not written out');
    return written;
  }

  async all(tx: CompanyTx, actor: Actor, rows: readonly TaskRow[]): Promise<Task[]> {
    const today = todayOf(actor);
    const faces = await memberFaces(
      tx,
      actor.companyId,
      rows.flatMap((row) => [row.assigneeId, row.giverId, row.doneBy, row.updatedBy]),
    );
    const label = await this.subjects.labels(
      tx,
      actor,
      rows.flatMap((row) => subjectOf(row) ?? []),
    );
    const comments = await countOfSubjects(
      tx,
      actor.companyId,
      'task.commented',
      rows.map(({ id }) => id),
    );
    const face = (id: string | null) => faces.get(id ?? '') ?? null;
    return rows.map((row) => {
      const subject = subjectOf(row);
      return {
        id: row.id,
        kind: row.kind,
        title: row.title,
        note: row.note,
        assignee: face(row.assigneeId) ?? { id: row.assigneeId, name: '', photoFileId: null },
        giver: face(row.giverId),
        dueOn: row.dueOn,
        dueTime: row.dueTime,
        section: taskSection({ dueOn: row.dueOn, isDone: row.doneAt !== null }, today),
        subject: subject === null ? null : { ...subject, label: label(subject) },
        doneAt: row.doneAt?.toISOString() ?? null,
        doneByName: face(row.doneBy)?.name ?? null,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        updatedByName: face(row.updatedBy)?.name ?? null,
        version: row.version,
        commentCount: comments.get(row.id) ?? 0,
        mayChange: mayChangeTask(actor, row),
        mayDelete: mayDeleteTask(actor, row),
        mayReturn: mayReturnTask(actor, { ...row, isDone: row.doneAt !== null }),
      };
    });
  }
}
